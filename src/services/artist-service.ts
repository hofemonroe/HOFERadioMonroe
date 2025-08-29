
import { db, storage } from '@/lib/firebase';
import { doc, getDoc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';

export interface Artist {
  id: string; // Should always be 'current'
  name: string;
  school: string;
  stats: string;
  article: string;
  imageUrl: string;
  imagePath: string;
  videoUrl?: string;
  updatedAt: Timestamp;
}

export type UpdatableArtist = Partial<Omit<Artist, 'id' | 'imageUrl' | 'imagePath' | 'updatedAt'>>;

const ARTIST_COLLECTION = 'artistOfTheWeek';
const ARTIST_DOC_ID = 'current';

// Generic file upload helper
async function uploadFile(
  file: File,
  path: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed',
      (snapshot) => onProgress?.((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
      (error) => reject(error),
      () => getDownloadURL(uploadTask.snapshot.ref).then(resolve).catch(reject)
    );
  });
}

/**
 * Fetches the current Artist of the Week data.
 */
export async function getArtistOfTheWeek(): Promise<Artist | null> {
  const docRef = doc(db, ARTIST_COLLECTION, ARTIST_DOC_ID);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Artist;
  }
  
  // If the document doesn't exist, return a default structure or null
  console.log("Artist of the Week document does not exist.");
  return null;
}

/**
 * Updates the Artist of the Week data. Creates the document if it doesn't exist.
 */
export async function updateArtistOfTheWeek(
  artistData: UpdatableArtist,
  newImageFile?: File | null,
  onProgress?: (progress: number) => void
): Promise<void> {
  const docRef = doc(db, ARTIST_COLLECTION, ARTIST_DOC_ID);
  const docSnap = await getDoc(docRef);

  const dataToUpdate: { [key: string]: any } = { 
    ...artistData,
    updatedAt: Timestamp.now(),
   };

  // If a new image is provided, handle the upload
  if (newImageFile) {
    const oldImagePath = docSnap.exists() ? docSnap.data()?.imagePath : null;
    
    if (oldImagePath) {
      try {
        await deleteObject(ref(storage, oldImagePath));
      } catch (error) {
        console.warn("Could not delete old artist image, it might not exist:", error);
      }
    }
    
    const newImagePath = `artist-images/${Date.now()}_${newImageFile.name}`;
    const newImageUrl = await uploadFile(newImageFile, newImagePath, onProgress);
    
    dataToUpdate.imageUrl = newImageUrl;
    dataToUpdate.imagePath = newImagePath;
  }

  // If the document exists, update it. Otherwise, create it.
  if (docSnap.exists()) {
    await updateDoc(docRef, dataToUpdate);
  } else {
    // Ensure all required fields are present for creation
    const requiredFields = ['name', 'school', 'stats'];
    const missingField = requiredFields.find(field => !(field in dataToUpdate));
    
    if(missingField && !newImageFile) {
        // This case should ideally not be hit with the form validation
        throw new Error(`Cannot create Artist of the Week. Missing required field: ${missingField}`);
    }
    if (!dataToUpdate.imageUrl) {
        dataToUpdate.imageUrl = '';
        dataToUpdate.imagePath = '';
    }

    await setDoc(docRef, dataToUpdate);
  }
}
