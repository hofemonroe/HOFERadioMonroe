
'use server';

import { db, storage } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, deleteDoc, query, where, documentId } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';

export interface DjDrop {
  id: string;
  name: string;
  url: string;
  filePath: string;
}

const DJ_DROPS_COLLECTION = 'djDrops';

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
 * Uploads a DJ drop audio file.
 */
export async function uploadDjDrop(
  file: File,
  onProgress: (progress: number) => void
): Promise<void> {
  const filePath = `${DJ_DROPS_COLLECTION}/${file.name}_${Date.now()}`;
  const url = await uploadFile(file, filePath, onProgress);

  await addDoc(collection(db, DJ_DROPS_COLLECTION), {
    name: file.name,
    url,
    filePath,
  });
}

/**
 * Fetches all DJ drops from Firestore.
 */
export async function getDjDrops(): Promise<DjDrop[]> {
  const dropsCollection = collection(db, DJ_DROPS_COLLECTION);
  const dropSnapshot = await getDocs(dropsCollection);
  return dropSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DjDrop));
}

/**
 * Deletes a DJ drop from Firestore and its file from Storage.
 */
export async function deleteDjDrop(drop: DjDrop): Promise<void> {
  await deleteDoc(doc(db, DJ_DROPS_COLLECTION, drop.id));
  if (drop.filePath) {
    try {
      await deleteObject(ref(storage, drop.filePath));
    } catch (error: any) {
       if (error.code !== 'storage/object-not-found') {
        console.error(`Failed to delete drop file at ${drop.filePath}:`, error);
      }
    }
  }
}
