
'use server';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { SongMetadata } from './music-service';

const PLAYER_STATE_COLLECTION = 'playerState';

export interface PlayerState {
  currentSong: SongMetadata;
  playlist: SongMetadata[];
  isPlaying: boolean;
  songStartedAt: number; // Timestamp.now()
}

/**
 * Listens for real-time updates to a station's player state.
 * @param stationId The ID of the station to listen to.
 * @param callback A function to call with the new state.
 * @returns An unsubscribe function to stop listening.
 */
export function onPlayerStateChange(
  stationId: string,
  callback: (state: PlayerState | null) => void
): Unsubscribe {
  const docRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
  
  const unsubscribe = onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as PlayerState);
    } else {
      console.warn(`Player state for station "${stationId}" does not exist.`);
      callback(null);
    }
  }, (error) => {
    console.error(`Error listening to player state for "${stationId}":`, error);
    callback(null);
  });

  return unsubscribe;
}

/**
 * Updates the player state for a given station.
 * @param stationId The ID of the station to update.
 * @param newState The new state to set.
 */
export async function updatePlayerState(
  stationId: string,
  newState: PlayerState
): Promise<void> {
  const docRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
  await setDoc(docRef, newState);
}
