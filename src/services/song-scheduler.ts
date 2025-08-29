
import { getLivePlayerState, setNextSong } from "./player-state-service";
import { getAvailableSongs } from "./music-service.server";
import type { SongMetadata } from "./music-service";

const CHECK_INTERVAL = 1000; // Check every second
const MAX_SONG_STALE_TIME = 10 * 60 * 1000; // 10 minutes, a fallback for songs with no duration
const SONG_END_BUFFER_MS = 1500; // A buffer to account for delays and ensure song finishes before advancing.

/**
 * A robust shuffling algorithm (Fisher-Yates).
 */
function shuffle<T>(array: T[]): T[] {
    let currentIndex = array.length;
    const newArray = [...array]; // Create a copy

    // While there remain elements to shuffle.
    while (currentIndex !== 0) {
        // Pick a remaining element.
        const randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;

        // And swap it with the current element.
        [newArray[currentIndex], newArray[randomIndex]] = [
            newArray[randomIndex], newArray[currentIndex]];
    }

    return newArray;
}


/**
 * Manages the automated playback schedule for a single radio station.
 * This class is designed to run in a long-running server process.
 */
export class SongScheduler {
    private stationId: string;
    private timer: NodeJS.Timeout | null = null;
    private isRunning: boolean = false;
    private isProcessing: boolean = false; // A lock to prevent concurrent ticks

    private songLibrary: SongMetadata[] = [];
    private shuffledPlaylist: SongMetadata[] = [];
    private currentPlaylistIndex = 0;

    constructor(stationId: string) {
        this.stationId = stationId;
        console.log(`[${this.stationId}] Scheduler initialized.`);
    }

    private async refreshAndShuffleLibrary(): Promise<boolean> {
        console.log(`[${this.stationId}] Refreshing and shuffling song library...`);
        try {
            this.songLibrary = await getAvailableSongs();
            if (this.songLibrary.length === 0) {
                console.warn(`[${this.stationId}] Library is empty. Cannot create playlist.`);
                this.shuffledPlaylist = [];
                return false;
            }
            this.shuffledPlaylist = shuffle(this.songLibrary);
            this.currentPlaylistIndex = 0;
            console.log(`[${this.stationId}] Library refreshed with ${this.shuffledPlaylist.length} songs.`);
            return true;
        } catch (error) {
             console.error(`[${this.stationId}] CRITICAL: Failed to refresh song library.`, error);
             this.shuffledPlaylist = [];
             return false;
        }
    }

    public async start(): Promise<void> {
        if (this.isRunning) {
            console.log(`[${this.stationId}] Scheduler is already running.`);
            return;
        }
        
        const ready = await this.refreshAndShuffleLibrary();
        if (!ready) {
             console.error(`[${this.stationId}] Halting scheduler start due to initialization failure. Retrying in 30s.`);
             setTimeout(() => this.start(), 30000);
             return;
        }

        this.isRunning = true;
        console.log(`[${this.stationId}] Scheduler starting...`);
        this.tick();
    }

    public stop(): void {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
        this.isRunning = false;
        console.log(`[${this.stationId}] Scheduler stopped.`);
    }
    
    private async playNextSong(reason: string): Promise<void> {
        console.log(`[${this.stationId}] Advancing to next song. Reason: ${reason}`);

        // If we've reached the end of the playlist, refresh and reshuffle
        if (this.currentPlaylistIndex >= this.shuffledPlaylist.length) {
            console.log(`[${this.stationId}] End of playlist reached. Refreshing...`);
            const refreshed = await this.refreshAndShuffleLibrary();
            if (!refreshed) {
                 console.error(`[${this.stationId}] Cannot advance, library refresh failed. Waiting for next tick.`);
                 return;
            }
        }
        
        const nextSong = this.shuffledPlaylist[this.currentPlaylistIndex];
        
        if (!nextSong) {
            console.error(`[${this.stationId}] CRITICAL: Playlist is empty or index is out of bounds. Attempting to re-initialize.`);
            await this.refreshAndShuffleLibrary(); // Try to recover
            return;
        }

        const upNextForDisplay = this.shuffledPlaylist
            .slice(this.currentPlaylistIndex + 1, this.currentPlaylistIndex + 4)
            .map(song => song.id);

        try {
            await setNextSong(this.stationId, nextSong, upNextForDisplay);
            console.log(`[${this.stationId}] Now Playing: "${nextSong.title}" by ${nextSong.artist}`);
            // Only advance the index *after* successfully setting the next song
            this.currentPlaylistIndex++;
        } catch(e) {
            console.error(`[${this.stationId}] CRITICAL: Failed to set next song in player state.`, e);
        }
    }

    private async tick(): Promise<void> {
        if (!this.isRunning || this.isProcessing) {
            return;
        }
        this.isProcessing = true;

        try {
            const state = await getLivePlayerState(this.stationId);

            // Case 1: Station is offline or uninitialized. Start it.
            if (!state || !state.currentSongId || !state.currentSong) {
                await this.playNextSong("Station is offline or uninitialized. Starting playlist.");
            } else {
                // Case 2: Check if the current song has finished.
                const song = state.currentSong;
                const startedAt = state.startedAt.toMillis();
                const now = Date.now();
                const elapsedTimeMs = now - startedAt;

                let shouldAdvance = false;
                
                // If song has a valid duration, check if it's over, including the buffer.
                if (song.duration && song.duration > 0) {
                    const durationMs = song.duration * 1000;
                    if (elapsedTimeMs >= (durationMs + SONG_END_BUFFER_MS)) {
                        shouldAdvance = true;
                    }
                } 
                // Fallback for songs without duration or if they get stuck.
                else if (elapsedTimeMs > MAX_SONG_STALE_TIME) {
                    shouldAdvance = true;
                }

                if (shouldAdvance) {
                    await this.playNextSong(`Song "${song.title}" finished.`);
                }
            }
        } catch (error) {
            console.error(`[${this.stationId}] Error in scheduler tick.`, error);
        } finally {
            this.isProcessing = false;
            if (this.isRunning) {
                this.timer = setTimeout(() => this.tick(), CHECK_INTERVAL);
            }
        }
    }
}
