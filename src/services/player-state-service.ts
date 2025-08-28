
import { db } from '@/lib/firebase';
import { doc, onSnapshot, getDoc, setDoc, Timestamp, runTransaction } from "firebase/firestore";
import { SongMetadata, getRandomSong, incrementStreamCount } from './music-service';

const PLAYER_STATE_COLLECTION = 'playerState';
const LIVE_STATE_DOC_ID = 'live';

export interface LivePlayerState {
    currentSongId: string | null;
    currentSong: SongMetadata | null;
    startedAt: Timestamp;
}

/**
 * Attaches a real-time listener to the live player state document.
 * @param onStateChange Callback function to handle state updates.
 * @param onError Callback function to handle errors.
 * @returns An unsubscribe function to detach the listener.
 */
export function onPlayerStateChange(
    onStateChange: (state: LivePlayerState | null) => void,
    onError: (error: Error) => void
) {
    const docRef = doc(db, PLAYER_STATE_COLLECTION, LIVE_STATE_DOC_ID);
    
    const unsubscribe = onSnapshot(docRef, async (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data() as Omit<LivePlayerState, 'currentSong'>;
            
            // If there's a song, fetch its full metadata
            if (data.currentSongId) {
                const songDocRef = doc(db, 'songs', data.currentSongId);
                const songSnap = await getDoc(songDocRef);
                if (songSnap.exists()) {
                    onStateChange({
                        ...data,
                        currentSong: { id: songSnap.id, ...songSnap.data() } as SongMetadata,
                    });
                } else {
                    // Current song in state doesn't exist, advance to next
                    console.warn(`Song ${data.currentSongId} not found, advancing playlist.`);
                    await advanceToNextSong();
                    // The listener will pick up the new state automatically
                }
            } else {
                 // The document exists but there is no song. This can happen if the library is empty.
                 // We'll try to advance, which will either start the music or confirm it's empty.
                 await advanceToNextSong();
                 onStateChange({ ...data, currentSong: null });
            }
        } else {
            // No live state, the document doesn't exist. Let's create it and start the music.
            console.log("No live player state document. Initializing station.");
            await advanceToNextSong(); 
            // The listener will be triggered again once the document is created.
        }
    }, (error) => {
        console.error("Error listening to player state:", error);
        onError(error);
    });

    return unsubscribe;
}

/**
 * Fetches the current live player state once.
 * @returns The current LivePlayerState or null if it doesn't exist.
 */
export async function getLivePlayerState(): Promise<LivePlayerState | null> {
    const docRef = doc(db, PLAYER_STATE_COLLECTION, LIVE_STATE_DOC_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
         if (data.currentSongId) {
            const songDocRef = doc(db, 'songs', data.currentSongId);
            const songSnap = await getDoc(songDocRef);
            if (songSnap.exists()) {
                return {
                    ...data,
                    currentSong: { id: songSnap.id, ...songSnap.data() } as SongMetadata,
                } as LivePlayerState
            }
         }
    }
    return null;
}

/**
 * Advances the station to the next random song.
 * This function is safe to be called by multiple clients; only the first one will succeed.
 * @param lastSongId The ID of the song that just finished, to avoid playing it again.
 */
export async function advanceToNextSong(lastSongId?: string | null): Promise<void> {
    const stateDocRef = doc(db, PLAYER_STATE_COLLECTION, LIVE_STATE_DOC_ID);

    try {
        await runTransaction(db, async (transaction) => {
            const stateDoc = await transaction.get(stateDocRef);
            
            // Check if another client has already advanced the song
            if (stateDoc.exists() && lastSongId) {
                const currentState = stateDoc.data() as LivePlayerState;
                if (currentState.currentSongId !== lastSongId) {
                    // Another client beat us to it, so we do nothing.
                    console.log("Another client already advanced the song. Aborting transaction.");
                    return; 
                }
            }
            
            // If we are here, we are the first to advance the song.
            if (lastSongId) {
                 // Don't await this, let it run in the background.
                incrementStreamCount(lastSongId);
            }
            
            const nextSong = await getRandomSong(lastSongId || undefined);

            if (nextSong) {
                const newState = {
                    currentSongId: nextSong.id,
                    startedAt: Timestamp.now(),
                };
                transaction.set(stateDocRef, newState);
            } else {
                console.warn("No songs available to play.");
                // Optionally, clear the player state
                transaction.set(stateDocRef, { currentSongId: null, startedAt: Timestamp.now() });
            }
        });
    } catch (error) {
        console.error("Failed to advance to next song:", error);
        throw error;
    }
}
