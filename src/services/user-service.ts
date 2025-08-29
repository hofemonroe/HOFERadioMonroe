
import { auth, db, storage } from '@/lib/firebase';
import { User, updateProfile } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, setDoc } from 'firebase/firestore';

interface ProfileUpdatePayload {
    displayName?: string;
    photoFile?: File | null;
}

const ADMIN_EMAILS = ["admin@hofe.radio", "hofemonroe@gmail.com"];


/**
 * Updates a user's core Firebase Auth profile (displayName and photoURL)
 * and creates a corresponding document in the 'users' collection for rules.
 * @param user The current Firebase user object.
 * @param payload An object containing the new display name and/or photo file.
 * @returns The updated user object from auth state.
 */
export async function updateUserProfile(user: User, payload: ProfileUpdatePayload): Promise<User> {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== user.uid) {
        throw new Error("User must be logged in to update their profile.");
    }
    
    const authUpdatePayload: { displayName?: string, photoURL?: string } = {};

    // If a new photo file is provided, upload it to Storage
    if (payload.photoFile) {
        const avatarRef = ref(storage, `avatars/${user.uid}/${Date.now()}_${payload.photoFile.name}`);
        const snapshot = await uploadBytes(avatarRef, payload.photoFile);
        const photoURL = await getDownloadURL(snapshot.ref);
        authUpdatePayload.photoURL = photoURL;
    }
    
    // If a new display name is provided, add it to the payload
    if (payload.displayName !== undefined && payload.displayName !== user.displayName) {
        authUpdatePayload.displayName = payload.displayName;
    }

    // Only call updateProfile if there's something to update
    if (Object.keys(authUpdatePayload).length > 0) {
        await updateProfile(currentUser, authUpdatePayload);
        // We need to wait a bit for the auth object to reflect the changes
        // A better way is to reload the user, which forces a refresh from server
        await currentUser.reload();
    }

    // Create/update the user document in Firestore for security rules
    const userDocRef = doc(db, "users", currentUser.uid);
    await setDoc(userDocRef, {
        uid: currentUser.uid,
        email: currentUser.email,
        isAdmin: ADMIN_EMAILS.includes(currentUser.email || '')
    }, { merge: true });
    
    // The auth object on the client will update automatically via its own listeners.
    // Returning auth.currentUser ensures we send back the most up-to-date user object.
    return auth.currentUser!;
}
