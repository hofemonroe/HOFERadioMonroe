
import { db } from '@/lib/firebase';
import { doc, onSnapshot, getDoc, setDoc, Timestamp, runTransaction, Transaction } from "firebase/firestore";
import { SongMetadata, getRandomSong, getSongsByIds } from './music-service';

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
 * This function ensures the playlist moves forward seamlessly.
 * @param stationId The ID of the station to advance.
 */
export async function advanceToNextSong(stationId: string): Promise<void> {
    const stateDocRef = doc(db, PLAYER_STATE_COLLECTION, stationId);

    try {
        await runTransaction(db, async (transaction) => {
            const stateSnap = await transaction.get(stateDocRef);
            let currentSongData: SongMetadata | null = null;
            let currentState: LivePlayerState;
            let currentQueue: string[];

            if (stateSnap.exists()) {
                currentState = stateSnap.data() as LivePlayerState;
                currentQueue = Array.isArray(currentState.upNextQueue) ? currentState.upNextQueue : [];
                if(currentState.currentSongId) {
                    // Fetch the song that just finished to get its artist
                    const songDocSnap = await getDoc(doc(db, 'songs', currentState.currentSongId));
                    if (songDocSnap.exists()) {
                        currentSongData = { id: songDocSnap.id, ...songDocSnap.data() } as SongMetadata;
                    }
                }
            } else {
                // If no state exists, create a fresh one.
                currentState = { currentSongId: null, upNextQueue: [], startedAt: Timestamp.now() };
                currentQueue = [];
            }

            // The song that just finished (or is null on first run)
            const lastSongId = currentState.currentSongId;
            const lastArtist = currentSongData?.artist;

            // Determine the next song. Take from queue first.
            let nextSongId = currentQueue.shift() || null;
            
            // If queue was empty, get a new random song, excluding the last artist.
            if (!nextSongId) {
                const song = await getRandomSong(lastSongId ? [lastSongId] : [], lastArtist);
                if (song) {
                    nextSongId = song.id;
                }
            }
            
            const newQueue = [...currentQueue];
            
            // Replenish the queue to maintain its size.
            // Build a comprehensive list of songs to exclude to prevent repeats.
            const replenishExcludeIds = [lastSongId, nextSongId, ...newQueue].filter(id => id) as string[];
            
            while (newQueue.length < QUEUE_SIZE) {
                // We don't exclude artists when replenishing the queue to avoid running out of songs.
                const song = await getRandomSong(replenishExcludeIds);
                if (song) {
                    newQueue.push(song.id);
                    // Also exclude newly added songs from the next random pick in the same loop.
                    replenishExcludeIds.push(song.id); 
                } else {
                    console.warn(`[${stationId}] Could not find a new unique song to replenish the queue. The library might be too small.`);
                    break; // No more unique songs to add
                }
            }

            // Set the new state in the transaction.
            transaction.set(stateDocRef, {
                currentSongId: nextSongId,
                upNextQueue: newQueue,
                startedAt: Timestamp.now(),
            });
        });
    } catch (error) {
        console.error(`Transaction failed for advanceToNextSong on station ${stationId}:`, error);
        throw error;
    }
}
