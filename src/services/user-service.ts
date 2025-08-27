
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
    if (!user) {
        throw new Error("User must be logged in to update their profile.");
    }
    
    let photoURL = user.photoURL;

    // If a new photo file is provided, upload it to Storage
    if (payload.photoFile) {
        const avatarRef = ref(storage, `avatars/${user.uid}/${payload.photoFile.name}`);
        const snapshot = await uploadBytes(avatarRef, payload.photoFile);
        photoURL = await getDownloadURL(snapshot.ref);
    }
    
    // Update the profile in Firebase Auth
    await updateProfile(user, {
        displayName: payload.displayName,
        photoURL: photoURL,
    });
    
    // The user object in the auth state needs to be manually updated
    // after a profile change. We can return a representation of this,
    // but the `useAuth` hook will get the canonical update on the next reload.
    if (auth.currentUser) {
        // This is the most reliable way to get the updated user object
        await auth.currentUser.reload();
        return auth.currentUser;
    }

    throw new Error("Could not retrieve updated user profile.");
}
