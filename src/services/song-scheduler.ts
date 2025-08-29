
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
        console.log(`[${stationId}] Scheduler initialized.`);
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
        console.log(`[${this.stationId}] Advancing to next song.`);
        this.currentSongEndTime = null;
        this.lastSongId = null; 
        await advanceToNextSong(this.stationId);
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
            // If we know the end time, check if we should advance
            if (this.currentSongEndTime && Date.now() >= this.currentSongEndTime) {
                await this.advanceAndClearState();
            }

            // If we don't know the end time, let's find it.
            // This happens on startup or after advancing.
            if (!this.currentSongEndTime) {
                const state = await getLivePlayerState(this.stationId);
                if (state?.currentSongId) {
                    // Only update if the song is new
                    if (this.lastSongId !== state.currentSongId) {
                        await this.updateSongEndTime(state);
                        this.lastSongId = state.currentSongId;
                    }
                } else {
                     // If there's no song, advance to get one.
                    console.log(`[${this.stationId}] No song playing. Advancing to start playlist.`);
                    await advanceToNextSong(this.stationId);
                }
            }
        } catch (error) {
            console.error(`[${this.stationId}] Error in scheduler tick:`, error);
            // In case of error, advance the song to prevent getting stuck.
            await this.advanceAndClearState();
        }

        // Schedule the next check.
        if (this.isRunning) {
            this.timer = setTimeout(() => this.tick(), CHECK_INTERVAL);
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
            console.log(`[${this.stationId}] Now playing: "${currentSong.title}". Ends at: ${new Date(this.currentSongEndTime).toLocaleTimeString()}`);
        } else {
            // If song has no duration or duration is 0, advance immediately.
            console.warn(`[${this.stationId}] Song "${currentSong?.title}" (ID: ${currentSong?.id}) has no valid duration. Advancing immediately.`);
            await this.advanceAndClearState();
        }
    }
}
