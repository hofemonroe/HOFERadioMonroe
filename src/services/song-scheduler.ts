
import { advanceToNextSong, getLivePlayerState, LivePlayerState } from "./player-state-service";
import { getSongsByIds } from "./music-service";
import { Timestamp } from "firebase/firestore";

const CHECK_INTERVAL = 1000; // Check every second
const SCHEDULER_LATENCY_BUFFER = 2000; // 2 seconds buffer for scheduler latency

/**
 * Manages the automated playback schedule for a single radio station.
 */
export class SongScheduler {
    private stationId: string;
    private timer: NodeJS.Timeout | null = null;
    private isRunning: boolean = false;
    private currentSongEndTime: number | null = null;
    private lastSongId: string | null = null;

    constructor(stationId: string) {
        this.stationId = stationId;
        console.log(`[${this.stationId}] Scheduler initialized.`);
    }

    /**
     * Starts the scheduler loop.
     */
    public start(): void {
        if (this.isRunning) {
            console.log(`[${this.stationId}] Scheduler is already running.`);
            return;
        }
        this.isRunning = true;
        this.tick();
        console.log(`[${this.stationId}] Scheduler started.`);
    }

    /**
     * Stops the scheduler loop.
     */
    public stop(): void {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
        this.isRunning = false;
        console.log(`[${this.stationId}] Scheduler stopped.`);
    }
    
    private async advanceAndClearState() {
        console.log(`[${this.stationId}] Advancing to next song due to time expiration or error.`);
        this.currentSongEndTime = null;
        this.lastSongId = null; 
        try {
            await advanceToNextSong(this.stationId);
        } catch(e) {
            console.error(`[${this.stationId}] CRITICAL: Failed to advance to next song. Retrying in 5s.`, e);
            // Don't reschedule the tick immediately, let the finally block do it after a delay.
        }
    }

    /**
     * The main loop that checks the current song's status and advances
     * the playlist if necessary.
     */
    private async tick(): Promise<void> {
        if (!this.isRunning) {
            return;
        }

        try {
            // If we have a calculated end time, check if the song is over.
            if (this.currentSongEndTime && Date.now() >= this.currentSongEndTime) {
                await this.advanceAndClearState();
                // After advancing, we don't need to do anything else this tick.
                // The next tick will pick up the new song.
                return;
            }

            // If we DON'T have an end time (on startup, or after advancing), get the current state.
            if (!this.currentSongEndTime) {
                const state = await getLivePlayerState(this.stationId);
                
                // Case 1: There is a song playing.
                if (state?.currentSongId) {
                    // Only process if it's a new song we haven't seen before.
                    if (this.lastSongId !== state.currentSongId) {
                        this.lastSongId = state.currentSongId;
                        await this.updateSongEndTime(state);
                    }
                } 
                // Case 2: There is no song playing. Advance to get one.
                else {
                    console.log(`[${this.stationId}] No song is playing. Advancing to start the playlist.`);
                    await this.advanceAndClearState();
                }
            }
        } catch (error) {
            console.error(`[${this.stationId}] Error in scheduler tick:`, error);
            // If any error occurs, we assume the state is bad and advance to the next song.
            await this.advanceAndClearState();
        } finally {
            // ALWAYS schedule the next tick to ensure the scheduler doesn't die.
            if (this.isRunning) {
                this.timer = setTimeout(() => this.tick(), CHECK_INTERVAL);
            }
        }
    }

    /**
     * Calculates and sets the end time for the currently playing song.
     * @param state The current LivePlayerState of the station.
     */
    private async updateSongEndTime(state: LivePlayerState): Promise<void> {
        if (!state.currentSongId) {
            this.currentSongEndTime = null;
            return;
        }

        const songData = await getSongsByIds([state.currentSongId]);
        const currentSong = songData[0];

        if (currentSong && currentSong.duration && currentSong.duration > 0) {
            const startTime = state.startedAt.toMillis();
            const durationMs = currentSong.duration * 1000;
            this.currentSongEndTime = startTime + durationMs - SCHEDULER_LATENCY_BUFFER;
            console.log(`[${this.stationId}] Now playing: "${currentSong.title}". Scheduled to end at: ${new Date(this.currentSongEndTime).toLocaleTimeString()}`);
        } else {
            // If the song has no duration or something is wrong, we advance immediately.
            console.warn(`[${this.stationId}] Song "${currentSong?.title}" (ID: ${currentSong?.id}) has no valid duration. Advancing immediately.`);
            await this.advanceAndClearState();
        }
    }
}
