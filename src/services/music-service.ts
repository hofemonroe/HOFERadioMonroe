
import { db, storage } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, setDoc, deleteDoc, query, where } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

export interface SongMetadata {
  id: string;
  title: string;
  artist: string;
  url: string;
}

const SONGS_COLLECTION = 'songs';
const FAVORITES_COLLECTION = 'favorites';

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

    const storageRef = ref(storage, `${SONGS_COLLECTION}/${file.name}_${Date.now()}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress(progress);
      },
      (error) => {
        console.error("Upload failed:", error);
        reject(error);
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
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
export async function getSongs(): Promise<SongMetadata[]> {
  const songsCollection = collection(db, SONGS_COLLECTION);
  const songSnapshot = await getDocs(songsCollection);
  
  const songs: SongMetadata[] = [];
  for (const doc of songSnapshot.docs) {
    songs.push({ id: doc.id, ...doc.data() } as SongMetadata);
  }

  return songs;
}

/**
 * Adds or removes a song from a user's favorites.
 * @param userId The ID of the user.
 * @param songId The ID of the song.
 */
export async function toggleFavoriteSong(userId: string, songId: string): Promise<boolean> {
  const favoriteDocRef = doc(db, USERS_COLLECTION, userId, FAVORITES_COLLECTION, songId);
  const docSnap = await getDoc(favoriteDocRef);

  if (docSnap.exists()) {
    await deleteDoc(favoriteDocRef);
    return false; // Song was removed
  } else {
    const songDocRef = doc(db, SONGS_COLLECTION, songId);
    const songSnap = await getDoc(songDocRef);
    if (!songSnap.exists()) {
      throw new Error("Song does not exist!");
    }
    await setDoc(favoriteDocRef, songSnap.data());
    return true; // Song was added
  }
}

/**
 * Checks if a song is in a user's favorites.
 * @param userId The ID of the user.
 * @param songId The ID of the song.
 * @returns A promise that resolves to true if the song is a favorite, false otherwise.
 */
export async function isSongFavorite(userId: string, songId: string): Promise<boolean> {
    if (!userId || !songId) return false;
    const favoriteDocRef = doc(db, USERS_COLLECTION, userId, FAVORITES_COLLECTION, songId);
    const docSnap = await getDoc(favoriteDocRef);
    return docSnap.exists();
}


/**
 * Fetches all favorite songs for a user.
 * @param userId The ID of the user.
 * @returns A promise that resolves to an array of the user's favorite songs.
 */
export async function getFavoriteSongs(userId: string): Promise<SongMetadata[]> {
    const favoritesCollectionRef = collection(db, USERS_COLLECTION, userId, FAVORITES_COLLECTION);
    const querySnapshot = await getDocs(favoritesCollectionRef);
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as SongMetadata));
}

// It's good practice to have a top-level collection for users
// to store user-specific data that isn't directly related to auth.
const USERS_COLLECTION = 'users';
