
import { advanceToNextSong, getLivePlayerState } from "./player-state-service";

const CHECK_INTERVAL = 1000; // Check every second
const MAX_SONG_STALE_TIME = 10 * 60 * 1000; // 10 minutes, a fallback for songs with no duration

/**
 * Manages the automated playback schedule for a single radio station.
 * This class is designed to run in a long-running server process.
 */
export class SongScheduler {
    private stationId: string;
    private timer: NodeJS.Timeout | null = null;
    private isRunning: boolean = false;
    private isProcessing: boolean = false; // A lock to prevent concurrent ticks

    constructor(stationId: string) {
        this.stationId = stationId;
        console.log(`[${this.stationId}] Scheduler initialized.`);
    }

    public start(): void {
        if (this.isRunning) {
            console.log(`[${this.stationId}] Scheduler is already running.`);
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
        try {
            await advanceToNextSong(this.stationId);
        } catch(e) {
            console.error(`[${this.stationId}] CRITICAL: Failed to advance to next song.`, e);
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
            // Don't advance on generic error, wait for next tick.
        } finally {
            this.isProcessing = false;
            if (this.isRunning) {
                this.timer = setTimeout(() => this.tick(), CHECK_INTERVAL);
            }
        }
    }
}
