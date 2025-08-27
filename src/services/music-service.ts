import { db, storage } from '@/lib/firebase';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export interface SongMetadata {
  id: string;
  title: string;
  artist: string;
  url: string;
}

const SONGS_COLLECTION = 'songs';

/**
 * Uploads a song to Firebase Storage and saves its metadata to Firestore.
 * @param file The audio file to upload.
 * @param metadata The song's metadata (title, artist).
 * @returns The download URL of the uploaded song.
 */
export async function uploadSong(file: File, metadata: Omit<SongMetadata, 'id' | 'url'>): Promise<string> {
  if (!file) {
    throw new Error('No file provided for upload.');
  }

  // 1. Upload file to Firebase Storage
  const storageRef = ref(storage, `${SONGS_COLLECTION}/${file.name}_${Date.now()}`);
  const snapshot = await uploadBytes(storageRef, file);
  
  // 2. Get the download URL
  const downloadURL = await getDownloadURL(snapshot.ref);

  // 3. Save song metadata to Firestore
  await addDoc(collection(db, SONGS_COLLECTION), {
    ...metadata,
    url: downloadURL,
    fileName: snapshot.ref.name,
  });

  return downloadURL;
}

/**
 * Fetches all songs from the Firestore database.
 * @returns A promise that resolves to an array of song metadata.
 */
export async function getSongs(): Promise<SongMetadata[]> {
  const songsCollection = collection(db, SONGS_COLLECTION);
  const songSnapshot = await getDocs(songsCollection);
  
  const songs: SongMetadata[] = [];
  songSnapshot.forEach((doc) => {
    songs.push({ id: doc.id, ...doc.data() } as SongMetadata);
  });

  return songs;
}
