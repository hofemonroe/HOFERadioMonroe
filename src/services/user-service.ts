
import { auth, storage } from '@/lib/firebase';
import { User, updateProfile } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface ProfileUpdatePayload {
    displayName?: string;
    photoFile?: File | null;
}

/**
 * Updates a user's profile, including their display name and photo.
 * @param user The current Firebase user object.
 * @param payload An object containing the new display name and/or photo file.
 * @returns The updated user object from auth state.
 */
export async function updateUserProfile(user: User, payload: ProfileUpdatePayload): Promise<User> {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== user.uid) {
        throw new Error("User must be logged in to update their profile.");
    }
    
    const updatePayload: { displayName?: string, photoURL?: string } = {};

    // If a new photo file is provided, upload it to Storage
    if (payload.photoFile) {
        const avatarRef = ref(storage, `avatars/${user.uid}/${Date.now()}_${payload.photoFile.name}`);
        const snapshot = await uploadBytes(avatarRef, payload.photoFile);
        const photoURL = await getDownloadURL(snapshot.ref);
        if (photoURL !== user.photoURL) {
            updatePayload.photoURL = photoURL;
        }
    }
    
    // If a new display name is provided, add it to the payload
    if (payload.displayName !== undefined && payload.displayName !== user.displayName) {
        updatePayload.displayName = payload.displayName;
    }

    // Only call updateProfile if there's something to update
    if (Object.keys(updatePayload).length > 0) {
        await updateProfile(currentUser, updatePayload);
    }
    
    // The auth object on the client will update automatically via its own listeners.
    // We return the currentUser which may not have the absolute latest info immediately
    // but the UI will update once Firebase syncs.
    return currentUser;
}
