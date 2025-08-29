
'use server';

import { db } from '@/lib/firebase';
import { collection, doc, getDocs, query, where, limit, documentId } from 'firebase/firestore';
import { SongMetadata } from './music-service';

const SONGS_COLLECTION = 'songs';

/**
 * Fetches a random song from the library, optionally excluding specific IDs.
 * This function is intended for server-side use only.
 */
export async function getRandomSong(
    excludeIds: string[] = []
): Promise<SongMetadata | null> {
    const songsColl = collection(db, SONGS_COLLECTION);
    
    // Attempt to get a random document by generating a random ID and querying around it.
    // This is more efficient than fetching all documents on large collections.
    const randomId = doc(collection(db, '_')).id;
    
    // Query for a document with an ID greater than or equal to the random one.
    let q = query(songsColl, where(documentId(), '>=', randomId));
    if (excludeIds.length > 0) {
        // Firestore's `not-in` query is limited to 30 values. We'll respect that.
        q = query(q, where(documentId(), 'not-in', excludeIds.slice(0, 30)));
    }
    q = query(q, limit(1));

    let querySnapshot = await getDocs(q);

    // If the first query returns no results (i.e., we're at the end of the collection),
    // wrap around and query for documents with an ID less than the random one.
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

    // Fallback if the random method fails or the only available songs were excluded.
    // This could happen if the number of songs is very small.
    console.warn(`[getRandomSong] Random selection failed. Attempting broad query. Excluded IDs: ${excludeIds.length}`);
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
