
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
    
    const maxAttempts = 15; // Try up to 15 times to find a suitable random song.
    for (let i = 0; i < maxAttempts; i++) {
        // Generate a random ID to start the query from
        const randomId = doc(collection(db, '_')).id;
        let q = query(songsColl, where(documentId(), '>=', randomId), limit(1));
        let querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            // If we're at the end, wrap around to the beginning
            q = query(songsColl, where(documentId(), '<', randomId), limit(1));
            querySnapshot = await getDocs(q);
        }

        if (!querySnapshot.empty) {
            const docResult = querySnapshot.docs[0];
            const song = { id: docResult.id, ...docResult.data() } as SongMetadata;

            // Check if the found song is valid according to exclusion criteria
            const isExcludedId = excludeIds.includes(song.id);
            
            if (!isExcludedId) {
                return song; // Found a valid song
            }
        }
    }
    
    // Fallback: If random attempts fail, query for any song not in the exclude list.
    console.warn("Random song attempts failed, performing a broader search.");
    let fallbackConstraints = [limit(10)]; // Get a few to check
    if(excludeIds.length > 0) {
        fallbackConstraints.push(where(documentId(), 'not-in', excludeIds.slice(0, 30)));
    }
    
    const fallbackQuery = query(songsColl, ...fallbackConstraints);
    const fallbackSnapshot = await getDocs(fallbackQuery);

    if (!fallbackSnapshot.empty) {
        // Just return the first one from the fallback
        const docResult = fallbackSnapshot.docs[0];
        return { id: docResult.id, ...docResult.data() } as SongMetadata;
    }

    console.warn("Could not find any song to select from the library that matches the criteria.");
    return null;
}

