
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
 * @returns The updated user object.
 */
export async function updateUserProfile(user: User, payload: ProfileUpdatePayload): Promise<User> {
    if (!auth.currentUser || auth.currentUser.uid !== user.uid) {
        throw new Error("User must be logged in to update their profile.");
    }
    
    let photoURL = user.photoURL;

    // If a new photo file is provided, upload it to Storage
    if (payload.photoFile) {
        const avatarRef = ref(storage, `avatars/${user.uid}/${Date.now()}_${payload.photoFile.name}`);
        const snapshot = await uploadBytes(avatarRef, payload.photoFile);
        photoURL = await getDownloadURL(snapshot.ref);
    }
    
    // Create the update object, making sure not to pass undefined values
    const profileDataToUpdate: { displayName?: string; photoURL?: string | null } = {};
    if (payload.displayName !== undefined && payload.displayName !== user.displayName) {
        profileDataToUpdate.displayName = payload.displayName;
    }
    if (photoURL !== user.photoURL) {
        profileDataToUpdate.photoURL = photoURL;
    }

    // Only call updateProfile if there's something to update
    if (Object.keys(profileDataToUpdate).length > 0) {
        await updateProfile(auth.currentUser, profileDataToUpdate);
    }
    
    // After updating, we must reload the user object to get the latest state from Firebase servers.
    // This is the most critical step.
    await auth.currentUser.reload();

    // The reloaded user is the source of truth.
    const updatedUser = auth.currentUser;
    if (!updatedUser) {
        throw new Error("Could not retrieve updated user profile after reload.");
    }
    
    return updatedUser;
}
