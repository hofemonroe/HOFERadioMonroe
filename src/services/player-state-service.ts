
import { db } from '@/lib/firebase';
import { doc, onSnapshot, getDoc, setDoc, Timestamp, runTransaction } from "firebase/firestore";
import { SongMetadata } from './music-service';
import { getNextSongInPlaylist } from './playlist-service';

const PLAYER_STATE_COLLECTION = 'playerState';


export interface LivePlayerState {
    currentSongId: string | null;
    currentSong: SongMetadata | null; // This will be hydrated client-side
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
            const data = docSnap.data() as Omit<LivePlayerState, 'currentSong'>;
            
            if (data.currentSongId) {
                const songDocRef = doc(db, 'songs', data.currentSongId);
                const songSnap = await getDoc(songDocRef);
                if (songSnap.exists()) {
                    onStateChange({
                        ...data,
                        currentSong: { id: songSnap.id, ...songSnap.data() } as SongMetadata,
                    });
                } else {
                    console.warn(`Song ${data.currentSongId} not found for station ${stationId}.`);
                    // The player hook will handle advancing.
                    onStateChange({ ...data, currentSong: null }); 
                }
            } else {
                 onStateChange({ ...data, currentSong: null });
            }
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
        const data = docSnap.data();
         if (data.currentSongId) {
            const songDocRef = doc(db, 'songs', data.currentSongId);
            const songSnap = await getDoc(songDocRef);
            if (songSnap.exists()) {
                return {
                    ...data,
                    currentSong: { id: songSnap.id, ...docSnap.data() } as SongMetadata,
                } as LivePlayerState
            }
         }
         return { ...data, currentSong: null } as LivePlayerState;
    }
    return null;
}

/**
 * Advances a station to its next song.
 * This is now simplified and directly sets the next song based on the playlist.
 * @param stationId The ID of the station to advance.
 * @param finishedSongId The ID of the song that just finished.
 */
export async function advanceToNextSong(stationId: string, finishedSongId?: string): Promise<void> {
    const stateDocRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
     try {
        const nextSong = await getNextSongInPlaylist(stationId, finishedSongId);
        if (nextSong) {
            await setDoc(stateDocRef, {
                currentSongId: nextSong.id,
                startedAt: Timestamp.now(),
            });
        } else {
            console.warn(`No next song found for station ${stationId}. Playlist may be empty.`);
            await setDoc(stateDocRef, { currentSongId: null, startedAt: Timestamp.now() });
        }
    } catch (error) {
        console.error(`Failed to advance to next song for station ${stationId}:`, error);
        throw error;
    }
}
