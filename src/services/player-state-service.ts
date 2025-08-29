
import { db } from '@/lib/firebase';
import { doc, onSnapshot, getDoc, setDoc, Timestamp, runTransaction, Transaction } from "firebase/firestore";
import { SongMetadata, getRandomSong, getSongsByIds } from './music-service';

const PLAYER_STATE_COLLECTION = 'playerState';
const QUEUE_SIZE = 3;

export interface LivePlayerState {
    currentSongId: string | null;
    currentSong: SongMetadata | null; // Denormalized for convenience
    upNextQueue: string[]; // Array of song IDs
    startedAt: Timestamp;
}

/**
 * Attaches a real-time listener to a station's player state document.
 * @param stationId The ID of the station to listen to.
 * @param onStateChange Callback function to handle state updates.
 * @param onError Callback function to handle errors.
 * @returns An unsubscribe function to detach the listener.
 */
export function onPlayerStateChange(
    stationId: string,
    onStateChange: (state: LivePlayerState | null) => void,
    onError: (error: Error) => void
) {
    const docRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
    
    const unsubscribe = onSnapshot(docRef, async (docSnap) => {
        if (docSnap.exists()) {
            onStateChange(docSnap.data() as LivePlayerState);
        } else {
            console.log(`No live player state for station ${stationId}.`);
            onStateChange(null);
        }
    }, onError);

    return unsubscribe;
}

/**
 * Fetches the current live player state for a station once.
 * @param stationId The ID of the station.
 * @returns The current LivePlayerState or null if it doesn't exist.
 */
export async function getLivePlayerState(stationId: string): Promise<LivePlayerState | null> {
    const docRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data() as LivePlayerState;
    }
    return null;
}

/**
 * Advances a station to the next song using a transactional update.
 * This function ensures the playlist moves forward seamlessly.
 * @param stationId The ID of the station to advance.
 */
export async function advanceToNextSong(stationId: string): Promise<void> {
    const stateDocRef = doc(db, PLAYER_STATE_COLLECTION, stationId);

    try {
        await runTransaction(db, async (transaction) => {
            const stateSnap = await transaction.get(stateDocRef);
            let currentState: LivePlayerState;
            let currentQueue: string[];
            let lastSongId: string | null = null;
            let lastArtist: string | undefined;

            if (stateSnap.exists()) {
                currentState = stateSnap.data() as LivePlayerState;
                currentQueue = Array.isArray(currentState.upNextQueue) ? currentState.upNextQueue : [];
                lastSongId = currentState.currentSongId;
                lastArtist = currentState.currentSong?.artist;
            } else {
                // If no state exists, create a fresh one.
                currentState = { currentSongId: null, currentSong: null, upNextQueue: [], startedAt: Timestamp.now() };
                currentQueue = [];
            }

            // Determine the next song. Take from queue first.
            let nextSongId = currentQueue.shift() || null;
            let nextSong: SongMetadata | null = null;
            
            // Replenish the queue to maintain its size.
            const newQueue = [...currentQueue];
            let replenishExcludeIds = [lastSongId, ...newQueue].filter(id => id) as string[];
            let lastArtistForReplenish: string | undefined = lastArtist;

            // If the queue was empty, we need to find a new song now.
            if (!nextSongId) {
                nextSong = await getRandomSong(lastSongId ? [lastSongId] : [], lastArtist);
                nextSongId = nextSong?.id || null;
            }
            
            if (nextSongId) {
                 replenishExcludeIds.push(nextSongId);
                 // If we had to get a new random song, its artist should be excluded from immediate replenish.
                 if(nextSong) {
                    lastArtistForReplenish = nextSong.artist;
                 }
            }
            
            while (newQueue.length < QUEUE_SIZE) {
                const song = await getRandomSong(replenishExcludeIds, lastArtistForReplenish);
                if (song) {
                    newQueue.push(song.id);
                    replenishExcludeIds.push(song.id); 
                    lastArtistForReplenish = song.artist; // Don't play the same artist twice in the replenished queue either
                } else {
                    console.warn(`[${stationId}] Could not find a new unique song to replenish the queue. The library might be too small.`);
                    break; // No more unique songs to add
                }
            }

            // Get the full song object for denormalization
            if (nextSongId && !nextSong) {
                const songs = await getSongsByIds([nextSongId]);
                nextSong = songs[0] || null;
            }

            // Set the new state in the transaction.
            transaction.set(stateDocRef, {
                currentSongId: nextSongId,
                currentSong: nextSong,
                upNextQueue: newQueue,
                startedAt: Timestamp.now(),
            });
        });
    } catch (error) {
        console.error(`Transaction failed for advanceToNextSong on station ${stationId}:`, error);
        throw error;
    }
}
