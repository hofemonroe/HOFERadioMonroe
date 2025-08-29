
'use server';
import { db } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { SongMetadata } from './music-service';

const PLAYER_STATE_COLLECTION = 'playerState';

export interface PlayerState {
  currentSong: SongMetadata;
  playlist: SongMetadata[];
  isPlaying: boolean;
  songStartedAt: number; // Timestamp.now()
}

/**
 * Updates the player state for a given station.
 * @param stationId The ID of the station to update.
 * @param newState The new state to set, or null if the station is offline.
 */
export async function updatePlayerState(
  stationId: string,
  newState: PlayerState | null
): Promise<void> {
  const docRef = doc(db, PLAYER_STATE_COLLECTION, stationId);
  await setDoc(docRef, newState);
}
