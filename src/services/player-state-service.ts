
import { db } from '@/lib/firebase';
import { doc, onSnapshot, getDoc, setDoc, Timestamp } from "firebase/firestore";
import { SongMetadata } from './music-service';


const PLAYER_STATE_COLLECTION = 'playerState';

export interface LivePlayerState {
    currentSongId: string | null;
    currentSong: SongMetadata | null; // Denormalized for convenience
    upNextQueue: string[]; // Array of song IDs, just for display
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
 * Updates the player state with a new song. This should be called by the SongScheduler.
 * @param stationId The ID of the station to update.
 * @param nextSong The next song to be played.
 * @param upNextQueue A list of song IDs for display purposes.
 */
export async function setNextSong(stationId: string, nextSong: SongMetadata, upNextQueue: string[]): Promise<void> {
    const stateDocRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
    
    const newState: LivePlayerState = {
        currentSongId: nextSong.id,
        currentSong: nextSong,
        upNextQueue: upNextQueue, // Just for display
        startedAt: Timestamp.now(),
    };
    
    await setDoc(stateDocRef, newState);
}
