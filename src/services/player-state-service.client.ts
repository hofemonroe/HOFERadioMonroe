
'use client';

import { db } from '@/lib/firebase';
import { doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import type { PlayerState } from './player-state-service';

const PLAYER_STATE_COLLECTION = 'playerState';

/**
 * Listens for real-time updates to a station's player state.
 * This is a client-side function.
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
