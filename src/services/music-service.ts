
import { db, storage } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, setDoc, deleteDoc, query, where, limit } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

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
export async function getSongs(): Promise<SongMetadata[]> {
  const songsCollection = collection(db, SONGS_COLLECTION);
  const songSnapshot = await getDocs(songsCollection);
  
  const songs: SongMetadata[] = [];
  for (const doc of songSnapshot.docs) {
    songs.push({ id: doc.id, ...doc.data() } as SongMetadata);
  }

  return songs;
}
