
import { advanceToNextSong, getLivePlayerState, LivePlayerState } from "./player-state-service";
import { getSongsByIds } from "./music-service";
import { Timestamp } from "firebase/firestore";

const CHECK_INTERVAL = 1000; // Check every second
const SCHEDULER_LATENCY_BUFFER = 2000; // 2 seconds buffer for scheduler latency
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

    // State trackers
    private lastSeenSongId: string | null = null;
    private currentSongEndTime: number | null = null;
    private songStartedAtTime: number | null = null;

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
        // Reset state trackers to force re-evaluation in the next tick
        this.lastSeenSongId = null;
        this.currentSongEndTime = null; 
        this.songStartedAtTime = null;
        try {
            await advanceToNextSong(this.stationId);
        } catch(e) {
            console.error(`[${this.stationId}] CRITICAL: Failed to advance to next song. Retrying in 5s.`, e);
            // In case of error, we don't schedule an immediate tick, but wait for the normal interval
        }
    }

    private async tick(): Promise<void> {
        if (!this.isRunning || this.isProcessing) {
            return;
        }
        this.isProcessing = true;

        try {
            // 1. Check if the current song is finished based on its known end time
            if (this.currentSongEndTime && Date.now() >= this.currentSongEndTime) {
                await this.advanceAndReset("Song finished playing based on calculated duration.");
            
            // 2. Fallback for stuck songs (e.g., no duration)
            } else if (this.songStartedAtTime && Date.now() - this.songStartedAtTime > MAX_SONG_STALE_TIME) {
                await this.advanceAndReset(`Song has been playing for over the max stale time of ${MAX_SONG_STALE_TIME / 60000} minutes.`);
            
            // 3. If we don't have an end time, or if the song has changed, fetch state and re-evaluate
            } else {
                const state = await getLivePlayerState(this.stationId);
                
                if (state && state.currentSongId) {
                    // If the song ID is new, we need to process it to calculate its end time.
                    if (state.currentSongId !== this.lastSeenSongId) {
                        await this.processNewSongState(state);
                    }
                } else {
                    // The station is offline or uninitialized. Try to start it.
                    await this.advanceAndReset("Station is offline or has no current song.");
                }
            }
        } catch (error) {
            console.error(`[${this.stationId}] Error in scheduler tick. Attempting to recover by advancing song.`, error);
            await this.advanceAndReset("Error in scheduler tick.");
        } finally {
            this.isProcessing = false;
            if (this.isRunning) {
                this.timer = setTimeout(() => this.tick(), CHECK_INTERVAL);
            }
        }
    }
    
    private async processNewSongState(state: LivePlayerState): Promise<void> {
        this.lastSeenSongId = state.currentSongId;
        console.log(`[${this.stationId}] Detected new song: ${state.currentSongId}`);
        
        if (!state.currentSongId) {
             await this.advanceAndReset("No current song ID in new state.");
            return;
        }

        const currentSong = state.currentSong; // Use denormalized song data
        const startTime = state.startedAt.toMillis();
        this.songStartedAtTime = startTime;

        if (currentSong?.duration && currentSong.duration > 0) {
            const durationMs = currentSong.duration * 1000;
            // The song should end at its start time plus its duration, minus a small buffer for our scheduler's latency.
            const endTime = startTime + durationMs - SCHEDULER_LATENCY_BUFFER;
            
            // If we're processing this state but the song should have already ended, it's a stale state. Advance immediately.
            if (Date.now() >= endTime) {
                await this.advanceAndReset(`Stale song detected on state change: "${currentSong.title}".`);
            } else {
                this.currentSongEndTime = endTime;
                console.log(`[${this.stationId}] Now playing: "${currentSong.title}". Scheduled to end at: ${new Date(this.currentSongEndTime).toLocaleTimeString()}`);
            }
        } else {
             // If song has no duration, we still set a timeout to advance it eventually.
             // The check for MAX_SONG_STALE_TIME in tick() will handle this.
             this.currentSongEndTime = null; 
             console.warn(`[${this.stationId}] Song "${currentSong?.title}" (ID: ${state.currentSongId}) has no valid duration. Will advance after timeout.`);
        }
    }
}
