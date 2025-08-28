
import { db } from '@/lib/firebase';
import { doc, onSnapshot, getDoc, setDoc, Timestamp, runTransaction, Transaction } from "firebase/firestore";
import { SongMetadata, getRandomSong } from './music-service';

const PLAYER_STATE_COLLECTION = 'playerState';
const QUEUE_SIZE = 3;

export interface LivePlayerState {
    currentSongId: string | null;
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
 * @param stationId The ID of the station to advance.
 */
export async function advanceToNextSong(stationId: string): Promise<void> {
    const stateDocRef = doc(db, PLAYER_STATE_COLLECTION, stationId);

    try {
        await runTransaction(db, async (transaction) => {
            const stateSnap = await transaction.get(stateDocRef);
            let currentState: LivePlayerState;
            let currentQueue: string[];

            if (stateSnap.exists()) {
                currentState = stateSnap.data() as LivePlayerState;
                // Ensure upNextQueue is always an array to prevent crashes
                currentQueue = Array.isArray(currentState.upNextQueue) ? currentState.upNextQueue : [];
            } else {
                // If no state exists, initialize a new one.
                currentState = {
                    currentSongId: null,
                    upNextQueue: [],
                    startedAt: Timestamp.now(),
                };
                currentQueue = [];
            }

            // Determine the songs to exclude from random selection
            const excludeIds = [currentState.currentSongId, ...currentQueue].filter(id => id !== null) as string[];

            // Promote the first song in the queue to current
            const newCurrentSongId = currentQueue[0] || null;
            const newQueue = currentQueue.slice(1);

            // Replenish the queue
            while (newQueue.length < QUEUE_SIZE) {
                const song = await getRandomSong([...excludeIds, ...newQueue]);
                if (song) {
                    newQueue.push(song.id);
                } else {
                    // Can't find any more unique songs, so break.
                    break;
                }
            }

            // If there was no queue and we still need a song, get one.
            let finalCurrentSongId = newCurrentSongId;
            if (!finalCurrentSongId) {
                const song = await getRandomSong(excludeIds);
                finalCurrentSongId = song?.id || null;
            }

            // Update the state in the transaction
            transaction.set(stateDocRef, {
                currentSongId: finalCurrentSongId,
                upNextQueue: newQueue,
                startedAt: Timestamp.now(),
            });
        });
    } catch (error) {
        console.error(`Transaction failed for advanceToNextSong on station ${stationId}:`, error);
        throw error;
    }
}
