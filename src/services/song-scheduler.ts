
import { getLivePlayerState, setNextSong } from "./player-state-service";
import { getAvailableSongs } from "./music-service.server";
import type { SongMetadata } from "./music-service";

const CHECK_INTERVAL = 1000; // Check every second
const MAX_SONG_STALE_TIME = 10 * 60 * 1000; // 10 minutes, a fallback for songs with no duration

/**
 * A robust shuffling algorithm.
 */
function shuffle<T>(array: T[]): T[] {
    let currentIndex = array.length,  randomIndex;
    const newArray = [...array]; // Create a copy

    // While there remain elements to shuffle.
    while (currentIndex !== 0) {
        // Pick a remaining element.
        randomIndex = Math.floor(Math.random() * currentIndex);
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

    private async refreshSongLibrary(): Promise<boolean> {
        console.log(`[${this.stationId}] Refreshing song library...`);
        try {
            this.songLibrary = await getAvailableSongs();
            if (this.songLibrary.length === 0) {
                console.warn(`[${this.stationId}] Library is empty after refresh.`);
                return false;
            }
            console.log(`[${this.stationId}] Library refreshed with ${this.songLibrary.length} songs.`);
            return true;
        } catch (error) {
             console.error(`[${this.stationId}] CRITICAL: Failed to refresh song library.`, error);
             return false;
        }
    }

    private async initializePlaylist(): Promise<boolean> {
        console.log(`[${this.stationId}] Initializing playlist...`);
        const success = await this.refreshSongLibrary();
        if(success) {
            this.shuffledPlaylist = shuffle(this.songLibrary);
            this.currentPlaylistIndex = 0;
            console.log(`[${this.stationId}] Playlist initialized with ${this.shuffledPlaylist.length} songs.`);
        }
        return success;
    }

    public async start(): Promise<void> {
        if (this.isRunning) {
            console.log(`[${this.stationId}] Scheduler is already running.`);
            return;
        }
        
        const ready = await this.initializePlaylist();
        if (!ready) {
             console.error(`[${this.stationId}] Halting scheduler start due to initialization failure.`);
             // Retry initialization after a delay
             setTimeout(() => this.start(), 30000); // Retry in 30 seconds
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
    
    private async advanceAndReset(reason: string) {
        console.log(`[${this.stationId}] Advancing to next song. Reason: ${reason}`);

        // Check if we need to reshuffle
        if (this.currentPlaylistIndex >= this.shuffledPlaylist.length) {
            console.log(`[${this.stationId}] End of playlist reached. Refreshing library and reshuffling.`);
            const refreshed = await this.refreshSongLibrary();
            if (!refreshed) {
                 console.error(`[${this.stationId}] Cannot advance, library refresh failed.`);
                 return; // Wait for next tick to retry
            }
            this.shuffledPlaylist = shuffle(this.songLibrary);
            this.currentPlaylistIndex = 0;
             if (this.shuffledPlaylist.length === 0) {
                console.error(`[${this.stationId}] CRITICAL: Reshuffled playlist is empty. Cannot advance.`);
                return; // Wait for next tick
            }
        }
        
        const nextSong = this.shuffledPlaylist[this.currentPlaylistIndex];
        
        if (!nextSong) {
            console.error(`[${this.stationId}] CRITICAL: No next song found at index ${this.currentPlaylistIndex}. Resetting playlist.`);
            await this.initializePlaylist();
            return;
        }

        this.currentPlaylistIndex++;
        
        const upNextForDisplay = this.shuffledPlaylist
            .slice(this.currentPlaylistIndex, this.currentPlaylistIndex + 3)
            .map(song => song.id);

        try {
            await setNextSong(this.stationId, nextSong, upNextForDisplay);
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

            // Case 1: The station is offline or has no song playing.
            if (!state || !state.currentSongId || !state.currentSong) {
                await this.advanceAndReset("Station is offline or uninitialized. Attempting to start.");
            } else {
                // Case 2: The current song has a valid duration.
                const song = state.currentSong;
                const startedAt = state.startedAt.toMillis();

                if (song.duration && song.duration > 0) {
                    const durationMs = song.duration * 1000;
                    const endTime = startedAt + durationMs;

                    if (Date.now() >= endTime + 500) { // Add 500ms buffer
                        await this.advanceAndReset(`Song "${song.title}" finished.`);
                    }
                // Case 3: The song is stale (playing too long, possibly no duration).
                } else if (Date.now() - startedAt > MAX_SONG_STALE_TIME) {
                    await this.advanceAndReset(`Song "${song.title}" exceeded max stale time.`);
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
