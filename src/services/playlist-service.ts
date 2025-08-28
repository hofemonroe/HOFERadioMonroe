
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs, orderBy, query, writeBatch, DocumentData } from "firebase/firestore";
import { SongMetadata } from "./music-service";

const PLAYLISTS_COLLECTION = 'playlists';

export interface Playlist {
    id: string; // stationId
    songs: SongMetadata[];
}

/**
 * Retrieves the playlist for a given station.
 * @param stationId The ID of the station (e.g., 'monroe', 'atlanta').
 * @returns A Playlist object or null if it doesn't exist.
 */
export async function getPlaylist(stationId: string): Promise<Playlist | null> {
    const songsCollectionRef = collection(db, PLAYLISTS_COLLECTION, stationId, 'songs');
    const q = query(songsCollectionRef, orderBy('order', 'asc'));
    const songsSnapshot = await getDocs(q);

    if (songsSnapshot.empty) {
        return { id: stationId, songs: [] };
    }

    const songs = songsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SongMetadata));
    return { id: stationId, songs };
}

/**
 * Updates the entire playlist for a station.
 * This is used for reordering, adding, and removing songs.
 * @param stationId The ID of the station.
 * @param songs An array of SongMetadata objects in their new order.
 */
export async function updatePlaylist(stationId: string, songs: SongMetadata[]): Promise<void> {
    const songsCollectionRef = collection(db, PLAYLISTS_COLLECTION, stationId, 'songs');
    const batch = writeBatch(db);

    // First, delete all existing songs in the playlist subcollection
    const existingSongsSnapshot = await getDocs(songsCollectionRef);
    existingSongsSnapshot.forEach(doc => {
        batch.delete(doc.ref);
    });

    // Then, add the new songs with their correct order
    songs.forEach((song, index) => {
        const songDocRef = doc(songsCollectionRef, song.id);
        batch.set(songDocRef, { ...song, order: index });
    });

    await batch.commit();
}


/**
 * Gets the next song in the playlist sequence.
 * If the finished song is the last one, it loops to the beginning.
 * If no song is provided, it returns the first song.
 * @param stationId The ID of the station.
 * @param finishedSongId The ID of the song that just finished.
 * @returns The next SongMetadata object or null if the playlist is empty.
 */
export async function getNextSongInPlaylist(stationId: string, finishedSongId?: string): Promise<SongMetadata | null> {
    const playlist = await getPlaylist(stationId);

    if (!playlist || playlist.songs.length === 0) {
        return null;
    }

    if (!finishedSongId) {
        return playlist.songs[0];
    }
    
    const currentIndex = playlist.songs.findIndex(song => song.id === finishedSongId);
    
    if (currentIndex === -1) {
        // If the song isn't in the playlist, just start from the beginning
        return playlist.songs[0];
    }

    const nextIndex = (currentIndex + 1) % playlist.songs.length;
    return playlist.songs[nextIndex];
}

/**
 * Gets the upcoming song in the playlist without advancing the state.
 * @param stationId The ID of the station.
 * @param currentSongId The ID of the song that is currently playing.
 * @returns The upcoming SongMetadata object or null.
 */
export async function getUpNextSong(stationId: string, currentSongId?: string): Promise<SongMetadata | null> {
    const playlist = await getPlaylist(stationId);

    if (!playlist || playlist.songs.length < 2) {
        // Not enough songs for an "up next"
        return null;
    }
    
    if (!currentSongId) {
        // If nothing is playing, "up next" is the first song
        return playlist.songs[0];
    }

    const currentIndex = playlist.songs.findIndex(song => song.id === currentSongId);

    if (currentIndex === -1) {
        // If current song isn't found, default to the first song as "up next"
        return playlist.songs[0];
    }

    const nextIndex = (currentIndex + 1) % playlist.songs.length;
    return playlist.songs[nextIndex];
}
