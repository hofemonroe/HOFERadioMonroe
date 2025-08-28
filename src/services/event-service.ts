
import { db, storage } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, Timestamp, getDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';

export interface Event {
  id: string;
  title: string;
  date: Timestamp;
  time: string;
  location: string;
  description: string;
  imageUrl: string;
  imagePath: string;
}

export type CreatableEvent = Omit<Event, 'id' | 'imageUrl' | 'imagePath'>;
export type UpdatableEvent = Partial<Omit<Event, 'id' | 'imageUrl' | 'imagePath'>>;


const EVENTS_COLLECTION = 'events';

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
 * Creates a new event with an image.
 */
export async function createEvent(
  eventData: CreatableEvent,
  imageFile: File,
  onProgress: (progress: number) => void
): Promise<void> {
  const imagePath = `event-images/${Date.now()}_${imageFile.name}`;
  const imageUrl = await uploadFile(imageFile, imagePath, onProgress);

  await addDoc(collection(db, EVENTS_COLLECTION), {
    ...eventData,
    imageUrl,
    imagePath,
  });
}

/**
 * Fetches all events from Firestore.
 */
export async function getEvents(): Promise<Event[]> {
  const eventsCollection = collection(db, EVENTS_COLLECTION);
  const eventSnapshot = await getDocs(eventsCollection);
  
  return eventSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event));
}


/**
 * Updates an existing event. Can also handle replacing the image.
 */
export async function updateEvent(
    eventId: string,
    eventData: UpdatableEvent,
    newImageFile?: File | null,
    onProgress?: (progress: number) => void
): Promise<void> {
    const eventRef = doc(db, EVENTS_COLLECTION, eventId);
    
    // Start with the text-based updates
    const dataToUpdate: { [key: string]: any } = { ...eventData };

    // If a new image is provided, handle the upload and deletion of the old one
    if (newImageFile && newImageFile.size > 0) {
        // Fetch the current event doc to get the old image path for deletion.
        const eventSnap = await getDoc(eventRef);
        const oldImagePath = eventSnap.data()?.imagePath;
        
        // If there's an old image, delete it first.
        if (oldImagePath) {
            try {
                await deleteObject(ref(storage, oldImagePath));
            } catch (error) {
                console.warn("Could not delete old event image, it might not exist:", error);
            }
        }
        
        // Upload the new image.
        const newImagePath = `event-images/${Date.now()}_${newImageFile.name}`;
        const newImageUrl = await uploadFile(newImageFile, newImagePath, onProgress);
        
        // Add new image details to the update object
        dataToUpdate.imageUrl = newImageUrl;
        dataToUpdate.imagePath = newImagePath;
    }

    // Perform the update with all changes
    await updateDoc(eventRef, dataToUpdate);
}

/**
 * Deletes an event and its image from storage.
 */
export async function deleteEvent(event: Event): Promise<void> {
  await deleteDoc(doc(db, EVENTS_COLLECTION, event.id));
  if (event.imagePath) {
    await deleteObject(ref(storage, event.imagePath));
  }
}

    