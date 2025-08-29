
import { db, storage } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, setDoc, deleteDoc, query, where, updateDoc, increment, getCountFromServer, limit, startAfter, DocumentSnapshot, collectionGroup, writeBatch, orderBy, documentId } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';

export interface SongMetadata {
  id: string;
  title: string;
  artist: string;
  url: string;
  duration?: number; // duration in seconds
  artistImageUrl?: string;
  songPath: string;
  artistImagePath?: string;
  likeCount?: number;
  streamCount?: number;
}

const SONGS_COLLECTION = 'songs';
const USERS_COLLECTION = 'users';
const FAVORITES_COLLECTION = 'favorites';

/**
 * Uploads a file to a specified path in Firebase Storage.
 * This is a generic helper to reduce code duplication.
 */
async function uploadFile(
  file: File,
  path: string,
  onProgress?: (progress: number) => void
): Promise<string> {
    return new Promise((resolve, reject) => {
        const storageRef = ref(storage, path);
        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on('state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                if (onProgress) onProgress(progress);
            },
            (error) => {
                console.error("Upload failed:", error);
                reject(error);
            },
            async () => {
                try {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(downloadURL);
                } catch (error) {
                    console.error("Failed to get download URL:", error);
                    reject(error);
                }
            }
        );
    });
}


/**
 * Uploads a song and its optional artist image.
 * @param songFile The audio file to upload.
 * @param artistImageFile The optional image file for the artist.
 * @param metadata The song's metadata (title, artist).
 * @param onProgress A callback function to report song upload progress.
 * @returns A promise that resolves when the upload is complete.
 */
export async function uploadSongWithArtistImage(
  songFile: File,
  artistImageFile: File | null,
  metadata: Omit<SongMetadata, 'id' | 'url' | 'artistImageUrl' | 'songPath' | 'artistImagePath'>,
  onProgress: (progress: number) => void
): Promise<void> {
  const songPath = `${SONGS_COLLECTION}/${songFile.name}_${Date.now()}`;
  const songUrl = await uploadFile(songFile, songPath, onProgress);

  // Get duration from the audio file
  const audio = new Audio(songUrl);
  const duration = await new Promise<number>((resolve) => {
    audio.addEventListener('loadedmetadata', () => {
        resolve(audio.duration);
    });
  });

  let artistImageUrl: string | undefined = undefined;
  let artistImagePath: string | undefined = undefined;
  if (artistImageFile) {
    artistImagePath = `artist-images/${artistImageFile.name}_${Date.now()}`;
    artistImageUrl = await uploadFile(artistImageFile, artistImagePath);
  }

  await addDoc(collection(db, SONGS_COLLECTION), {
    ...metadata,
    url: songUrl,
    songPath: songPath,
    duration: duration,
    artistImageUrl: artistImageUrl,
    artistImagePath: artistImagePath,
    fileName: songFile.name,
    likeCount: 0,
    streamCount: 0,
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
 * Fetches multiple songs by their IDs.
 * @param songIds An array of song IDs.
 * @returns A promise that resolves to an array of song metadata, in the order requested.
 */
export async function getSongsByIds(songIds: string[]): Promise<SongMetadata[]> {
    if (!songIds || songIds.length === 0) return [];
    
    // Firestore 'in' queries are limited to 30 items. Chunk the requests if necessary.
    const chunks = [];
    for (let i = 0; i < songIds.length; i += 30) {
        chunks.push(songIds.slice(i, i + 30));
    }

    const songPromises = chunks.map(chunk => 
        getDocs(query(collection(db, SONGS_COLLECTION), where(documentId(), 'in', chunk)))
    );
    
    const querySnapshots = await Promise.all(songPromises);
    
    const songsMap = new Map<string, SongMetadata>();
    querySnapshots.forEach(snapshot => {
        snapshot.docs.forEach(doc => {
            songsMap.set(doc.id, { id: doc.id, ...doc.data() } as SongMetadata);
        });
    });
    
    // Return songs in the original order requested.
    return songIds.map(id => songsMap.get(id)).filter((song): song is SongMetadata => !!song);
}

/**
 * Fetches a random song from the library, optionally excluding specific IDs and artists.
 * This function attempts to find a song that meets the criteria.
 */
export async function getRandomSong(
    excludeIds: string[] = [],
    excludeArtist?: string
): Promise<SongMetadata | null> {
    const songsColl = collection(db, SONGS_COLLECTION);
    const totalSongsSnap = await getCountFromServer(query(songsColl));
    const totalSongs = totalSongsSnap.data().count;
    
    if (totalSongs === 0) return null;
    
    const maxAttempts = 10; // Try up to 10 times to find a suitable random song.
    for (let i = 0; i < maxAttempts; i++) {
        const randomId = doc(collection(db, '_')).id;

        const constraints = [where(documentId(), '>=', randomId), limit(1)];
        let q = query(songsColl, ...constraints);
        let querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            // If we're at the end, wrap around to the beginning
            q = query(songsColl, where(documentId(), '<', randomId), limit(1));
            querySnapshot = await getDocs(q);
        }

        if (!querySnapshot.empty) {
            const docResult = querySnapshot.docs[0];
            const song = { id: docResult.id, ...docResult.data() } as SongMetadata;

            // Check if the found song is valid according to exclusion criteria
            const isExcludedId = excludeIds.includes(song.id);
            const isExcludedArtist = excludeArtist && song.artist === excludeArtist;

            if (!isExcludedId && !isExcludedArtist) {
                return song; // Found a valid song
            }
        }
    }
    
    // Fallback: If random attempts fail, query for any song not in the exclude list.
    // This is less random but ensures we return a song if possible.
    console.warn("Random song attempts failed, performing a broader search.");
    const fallbackQueryConstraints = [limit(1)];
    if(excludeIds.length > 0) {
        fallbackQueryConstraints.push(where(documentId(), 'not-in', excludeIds.slice(0, 30)));
    }
    const fallbackQuery = query(songsColl, ...fallbackQueryConstraints);
    const fallbackSnapshot = await getDocs(fallbackQuery);

    if (!fallbackSnapshot.empty) {
        const docResult = fallbackSnapshot.docs[0];
        return { id: docResult.id, ...docResult.data() } as SongMetadata;
    }

    console.warn("Could not find any song to select from the library that matches the criteria.");
    return null;
}


/**
 * Deletes a song from Firestore and its associated files from Storage.
 * @param song The metadata object of the song to delete.
 */
export async function deleteSong(song: SongMetadata): Promise<void> {
  // 1. Delete the Firestore document
  await deleteDoc(doc(db, SONGS_COLLECTION, song.id));

  // 2. Delete the song file from Storage
  try {
    const songRef = ref(storage, song.songPath);
    await deleteObject(songRef);
  } catch (error: any) {
    if (error.code !== 'storage/object-not-found') {
        console.error(`Failed to delete song file at ${song.songPath}:`, error);
    }
  }

  // 3. Delete the artist image file from Storage, if it exists
  if (song.artistImagePath) {
    try {
        const imageRef = ref(storage, song.artistImagePath);
        await deleteObject(imageRef);
    } catch (error: any) {
        if (error.code !== 'storage/object-not-found') {
            console.error(`Failed to delete artist image at ${song.artistImagePath}:`, error);
        }
    }
  }
}

/**
 * Adds or removes a song from a user's favorites and updates the like count.
 * @param userId The ID of the user.
 * @param songId The ID of the song.
 */
export async function toggleFavoriteSong(userId: string, songId: string): Promise<boolean> {
  const favoriteDocRef = doc(db, USERS_COLLECTION, userId, FAVORITES_COLLECTION, songId);
  const songDocRef = doc(db, SONGS_COLLECTION, songId);
  const docSnap = await getDoc(favoriteDocRef);

  if (docSnap.exists()) {
    await deleteDoc(favoriteDocRef);
    await updateDoc(songDocRef, { likeCount: increment(-1) });
    return false; // Song was removed
  } else {
    const songSnap = await getDoc(songDocRef);
    if (!songSnap.exists()) {
      throw new Error("Song does not exist!");
    }
    await setDoc(favoriteDocRef, songSnap.data());
    await updateDoc(songDocRef, { likeCount: increment(1) });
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

/**
 * Increments the stream count for a given song.
 * @param songId The ID of the song to update.
 */
export async function incrementStreamCount(songId: string): Promise<void> {
    if (!songId) return;
    const songDocRef = doc(db, SONGS_COLLECTION, songId);
    try {
        await updateDoc(songDocRef, {
            streamCount: increment(1)
        });
    } catch (error) {
        // It's possible the doc doesn't exist, so we can ignore the error
        console.warn(`Could not increment stream count for song ${songId}:`, error);
    }
}
