
'use server';

import { db } from '@/lib/firebase';
import { collection, doc, getDocs, query, where, limit, documentId, orderBy } from 'firebase/firestore';
import { SongMetadata } from './music-service';

const SONGS_COLLECTION = 'songs';

/**
 * Fetches all available songs from the library.
 * This function is intended for server-side use only.
 */
export async function getAvailableSongs(): Promise<SongMetadata[]> {
    const songsColl = collection(db, SONGS_COLLECTION);
    // Let the scheduler handle sorting.
    const snapshot = await getDocs(query(songsColl));
    if (snapshot.empty) {
        return [];
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SongMetadata));
}


/**
 * Fetches a random song from the library, optionally excluding specific IDs.
 * @deprecated This method is not efficient for preventing repeats and is replaced by the scheduler's internal playlist logic.
 */
export async function getRandomSong(
    excludeIds: string[] = []
): Promise<SongMetadata | null> {
    console.warn("[getRandomSong] This function is deprecated and should not be used by the new SongScheduler.");
    const songsColl = collection(db, SONGS_COLLECTION);
    
    const randomId = doc(collection(db, '_')).id;
    
    let q = query(songsColl, where(documentId(), '>=', randomId));
    if (excludeIds.length > 0) {
        q = query(q, where(documentId(), 'not-in', excludeIds.slice(0, 30)));
    }
    q = query(q, limit(1));

    let querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        let wrapQuery = query(songsColl, where(documentId(), '<', randomId));
         if (excludeIds.length > 0) {
            wrapQuery = query(wrapQuery, where(documentId(), 'not-in', excludeIds.slice(0, 30)));
        }
        wrapQuery = query(wrapQuery, limit(1));
        querySnapshot = await getDocs(wrapQuery);
    }
    
    if (!querySnapshot.empty) {
        const docResult = querySnapshot.docs[0];
        return { id: docResult.id, ...docResult.data() } as SongMetadata;
    }

    let fallbackQuery = query(songsColl, limit(1));
    if (excludeIds.length > 0) {
        fallbackQuery = query(songsColl, where(documentId(), 'not-in', excludeIds.slice(0, 30)), limit(1));
    }
    
    const fallbackSnapshot = await getDocs(fallbackQuery);
    if(!fallbackSnapshot.empty) {
        const docResult = fallbackSnapshot.docs[0];
        return { id: docResult.id, ...docResult.data() } as SongMetadata;
    }

    console.error("[getRandomSong] CRITICAL: Could not find any song to select from the library.");
    return null;
}
