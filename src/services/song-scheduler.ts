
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
    private currentSongEndTime: number | null = null;
    private songStartedAtTime: number | null = null;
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
        this.currentSongEndTime = null; 
        this.songStartedAtTime = null;
        try {
            await advanceToNextSong(this.stationId);
        } catch(e) {
            console.error(`[${this.stationId}] CRITICAL: Failed to advance to next song. Retrying in 5s.`, e);
        }
    }

    private async tick(): Promise<void> {
        if (!this.isRunning || this.isProcessing) {
            return;
        }
        this.isProcessing = true;

        try {
            // If we have a calculated end time, check if the song should be over.
            if (this.currentSongEndTime && Date.now() >= this.currentSongEndTime) {
                await this.advanceAndReset("Song finished playing based on duration.");
            // Fallback for stuck songs
            } else if (this.songStartedAtTime && Date.now() - this.songStartedAtTime > MAX_SONG_STALE_TIME) {
                await this.advanceAndReset("Song has been playing for over 10 minutes.");
            } else if (!this.currentSongEndTime) {
                // If we don't have an end time, it's startup or a new song has just been set.
                // We need to fetch the state and calculate the end time.
                const state = await getLivePlayerState(this.stationId);
                
                if (state?.currentSongId) {
                    await this.processNewSongState(state);
                } else {
                    // The station is offline or uninitialized. Start it up.
                    await this.advanceAndReset("Station is offline or uninitialized.");
                }
            }
        } catch (error) {
            console.error(`[${this.stationId}] Error in scheduler tick. Advancing to recover.`, error);
            await this.advanceAndReset("Error in scheduler tick.");
        } finally {
            this.isProcessing = false;
            if (this.isRunning) {
                this.timer = setTimeout(() => this.tick(), CHECK_INTERVAL);
            }
        }
    }
    
    private async processNewSongState(state: LivePlayerState): Promise<void> {
        if (!state.currentSongId) {
            await this.advanceAndReset("No current song ID in state.");
            return;
        }

        const songData = await getSongsByIds([state.currentSongId]);
        const currentSong = songData[0];
        const startTime = state.startedAt.toMillis();
        this.songStartedAtTime = startTime;

        if (currentSong?.duration && currentSong.duration > 0) {
            const durationMs = currentSong.duration * 1000;
            const endTime = startTime + durationMs - SCHEDULER_LATENCY_BUFFER;
            
            // If the calculated end time is in the past, the station is stale. Advance it.
            if (Date.now() >= endTime) {
                await this.advanceAndReset(`Stale song detected: "${currentSong.title}".`);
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
