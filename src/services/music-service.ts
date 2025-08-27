
import { getClientFirestore, getClientStorage } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, setDoc, deleteDoc, query, where, limit } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

export interface SongMetadata {
  id: string;
  title: string;
  artist: string;
  url: string;
  isFavorite?: boolean;
}

const SONGS_COLLECTION = 'songs';
const USERS_COLLECTION = 'users';
const FAVORITES_SUBCOLLECTION = 'favorites';
const FAVORITES_LIMIT = 8;


/**
 * Uploads a song to Firebase Storage and saves its metadata to Firestore.
 * @param file The audio file to upload.
 * @param metadata The song's metadata (title, artist).
 * @param onProgress A callback function to report upload progress.
 * @returns A promise that resolves to the download URL of the uploaded song.
 */
export async function uploadSong(
  file: File, 
  metadata: Omit<SongMetadata, 'id' | 'url'>,
  onProgress: (progress: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No file provided for upload.'));
    }

    const db = getClientFirestore();
    const storage = getClientStorage();

    // 1. Upload file to Firebase Storage
    const storageRef = ref(storage, `${SONGS_COLLECTION}/${file.name}_${Date.now()}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed',
      (snapshot) => {
        // Observe state change events such as progress, pause, and resume
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress(progress);
      },
      (error) => {
        // Handle unsuccessful uploads
        console.error("Upload failed:", error);
        reject(error);
      },
      async () => {
        // Handle successful uploads on complete
        try {
          // 2. Get the download URL
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

          // 3. Save song metadata to Firestore
          await addDoc(collection(db, SONGS_COLLECTION), {
            ...metadata,
            url: downloadURL,
            fileName: uploadTask.snapshot.ref.name,
          });

          resolve(downloadURL);
        } catch (error) {
          console.error("Failed to get download URL or save metadata:", error);
          reject(error);
        }
      }
    );
  });
}

/**
 * Fetches all songs from the Firestore database.
 * @returns A promise that resolves to an array of song metadata.
 */
export async function getSongs(userId?: string): Promise<SongMetadata[]> {
  const db = getClientFirestore();
  const songsCollection = collection(db, SONGS_COLLECTION);
  const songSnapshot = await getDocs(songsCollection);
  
  const songs: SongMetadata[] = [];
  for (const doc of songSnapshot.docs) {
    songs.push({ id: doc.id, ...doc.data() } as SongMetadata);
  }

  if (userId) {
    const favoriteSongs = await getFavoriteSongs(userId);
    const favoriteSongIds = new Set(favoriteSongs.map(s => s.id));
    return songs.map(song => ({
        ...song,
        isFavorite: favoriteSongIds.has(song.id),
    }));
  }

  return songs;
}

/**
 * Toggles a song's favorite status for a user.
 * @param userId The ID of the user.
 * @param songId The ID of the song.
 */
export async function toggleFavoriteSong(userId: string, songId: string) {
    const db = getClientFirestore();
    const favoritesCollectionRef = collection(db, USERS_COLLECTION, userId, FAVORITES_SUBCOLLECTION);
    const favoriteDocRef = doc(favoritesCollectionRef, songId);
    const docSnap = await getDoc(favoriteDocRef);

    if (docSnap.exists()) {
        // Song is already a favorite, so remove it
        await deleteDoc(favoriteDocRef);
    } else {
        // Song is not a favorite, so add it, but check the limit first
        const favoritesSnapshot = await getDocs(favoritesCollectionRef);
        if (favoritesSnapshot.size >= FAVORITES_LIMIT) {
            throw new Error(`You can only have up to ${FAVORITES_LIMIT} favorite songs.`);
        }
        
        const songDocRef = doc(db, SONGS_COLLECTION, songId);
        const songSnap = await getDoc(songDocRef);
        if (songSnap.exists()) {
            await setDoc(favoriteDocRef, songSnap.data());
        } else {
            throw new Error("Song not found");
        }
    }
}

/**
 * Fetches all favorite songs for a user.
 * @param userId The ID of the user.
 * @returns A promise that resolves to an array of the user's favorite songs.
 */
export async function getFavoriteSongs(userId: string): Promise<SongMetadata[]> {
    const db = getClientFirestore();
    const favoritesCollection = collection(db, USERS_COLLECTION, userId, FAVORITES_SUBCOLLECTION);
    const favoriteSnapshot = await getDocs(favoritesCollection);

    const songs: SongMetadata[] = [];
    favoriteSnapshot.forEach((doc) => {
        songs.push({ id: doc.id, ...doc.data(), isFavorite: true } as SongMetadata);
    });

    return songs;
}
