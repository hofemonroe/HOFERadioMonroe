
import { db, storage } from '@/lib/firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { User } from 'firebase/auth';
import { updateUserProfile as updateAuthProfile } from '@/services/user-service';

export interface UserProfileData {
    uid: string;
    email: string;
    displayName: string;
    photoURL: string;
    status?: string;
    bio?: string;
    photoGallery: string[]; // Array of image URLs
}

export interface ProfileUpdatePayload {
    displayName?: string;
    status?: string;
    bio?: string;
    avatarFile?: File | null;
    galleryFiles?: File[];
    existingGalleryUrls?: string[];
}

const PROFILES_COLLECTION = 'profiles';

/**
 * Fetches a user's profile from the 'profiles' collection.
 * Creates a default profile if one doesn't exist.
 */
export async function getUserProfile(uid: string): Promise<UserProfileData | null> {
    if (!uid) return null;
    const profileRef = doc(db, PROFILES_COLLECTION, uid);
    const profileSnap = await getDoc(profileRef);

    if (profileSnap.exists()) {
        return profileSnap.data() as UserProfileData;
    } else {
        // Profile doesn't exist, maybe it's a new user. We don't create it here,
        // let the update function handle creation on first edit.
        return null;
    }
}

/**
 * Uploads multiple files and returns their download URLs.
 */
async function uploadMultipleFiles(files: File[], path: string): Promise<string[]> {
    const uploadPromises = files.map(file => {
        const fileRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
        return uploadBytes(fileRef, file).then(snapshot => getDownloadURL(snapshot.ref));
    });
    return Promise.all(uploadPromises);
}

/**
 * Updates a user's auth profile and their extended profile in Firestore.
 */
export async function updateUserProfile(
    user: User,
    payload: ProfileUpdatePayload
): Promise<{ user: User, profile: UserProfileData }> {

    const profileRef = doc(db, PROFILES_COLLECTION, user.uid);
    let newAvatarUrl = user.photoURL;

    // 1. Update Auth Profile (Display Name & Avatar URL)
    const authUpdatePayload: { displayName?: string; photoFile?: File | null } = {};
    if (payload.displayName) authUpdatePayload.displayName = payload.displayName;
    if (payload.avatarFile) authUpdatePayload.photoFile = payload.avatarFile;
    
    const updatedUser = await updateAuthProfile(user, authUpdatePayload);
    newAvatarUrl = updatedUser.photoURL; // Get potentially new avatar URL

    // 2. Handle Gallery Photos
    const currentProfileSnap = await getDoc(profileRef);
    const currentProfileData = currentProfileSnap.data() as UserProfileData | undefined;
    const currentGallery = currentProfileData?.photoGallery || [];
    const keptUrls = payload.existingGalleryUrls || [];

    // Determine which old photos to delete
    const urlsToDelete = currentGallery.filter(url => !keptUrls.includes(url));
    const deletePromises = urlsToDelete.map(url => {
        try {
            return deleteObject(ref(storage, url));
        } catch (error) {
            console.warn(`Failed to delete old gallery photo: ${url}`, error);
            return Promise.resolve(); // Don't block update if deletion fails
        }
    });
    await Promise.all(deletePromises);
    
    // Upload new gallery photos
    let newGalleryUrls: string[] = [];
    if (payload.galleryFiles && payload.galleryFiles.length > 0) {
        newGalleryUrls = await uploadMultipleFiles(payload.galleryFiles, `profile-pictures/${user.uid}`);
    }

    // 3. Prepare Firestore Profile Data
    const profileData: UserProfileData = {
        uid: user.uid,
        email: user.email || '',
        displayName: updatedUser.displayName || '',
        photoURL: newAvatarUrl || '',
        status: payload.status || (currentProfileData?.status ?? ''),
        bio: payload.bio || (currentProfileData?.bio ?? ''),
        photoGallery: [...keptUrls, ...newGalleryUrls],
    };

    // 4. Update or Create Firestore Profile Document
    await setDoc(profileRef, profileData, { merge: true });

    return { user: updatedUser, profile: profileData };
}
