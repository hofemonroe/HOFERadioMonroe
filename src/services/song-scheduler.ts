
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

    private async initializePlaylist(): Promise<boolean> {
        console.log(`[${this.stationId}] Initializing playlist...`);
        try {
            this.songLibrary = await getAvailableSongs();
            if (this.songLibrary.length === 0) {
                console.error(`[${this.stationId}] CRITICAL: No songs found in the library. Scheduler cannot start.`);
                return false;
            }
            this.shuffledPlaylist = shuffle(this.songLibrary);
            this.currentPlaylistIndex = 0;
            console.log(`[${this.stationId}] Playlist initialized with ${this.shuffledPlaylist.length} songs.`);
            return true;
        } catch (error) {
            console.error(`[${this.stationId}] CRITICAL: Failed to fetch songs for playlist initialization.`, error);
            return false;
        }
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
            console.log(`[${this.stationId}] End of playlist reached. Reshuffling.`);
            this.shuffledPlaylist = shuffle(this.songLibrary);
            this.currentPlaylistIndex = 0;
             if (this.shuffledPlaylist.length === 0) {
                console.error(`[${this.stationId}] CRITICAL: Reshuffled playlist is empty. Cannot advance.`);
                // Attempt to re-initialize everything
                await this.initializePlaylist();
                if(this.shuffledPlaylist.length === 0) return; // Still no songs, wait for next tick
            }
        }
        
        const nextSong = this.shuffledPlaylist[this.currentPlaylistIndex];
        
        if (!nextSong) {
            console.error(`[${this.stationId}] CRITICAL: No next song found at index ${this.currentPlaylistIndex}.`);
            // Reset and try again
            await this.initializePlaylist();
            return;
        }

        this.currentPlaylistIndex++;
        
        // Prepare the "up next" queue for display purposes on the client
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

                    if (Date.now() >= endTime) {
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
