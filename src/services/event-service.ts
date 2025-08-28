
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
    
    let imageUrl;
    let imagePath;

    // Check if a new image file is provided.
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
        imageUrl = await uploadFile(newImageFile, newImagePath, onProgress);
        imagePath = newImagePath;
    }

    // Construct the data object for the update.
    const dataToUpdate: { [key: string]: any } = { ...eventData };
    if (imageUrl) dataToUpdate.imageUrl = imageUrl;
    if (imagePath) dataToUpdate.imagePath = imagePath;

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
