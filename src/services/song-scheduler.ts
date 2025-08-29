
'use server';

import { getAvailableSongs } from './music-service.server';
import { SongMetadata, incrementStreamCount } from './music-service';
import { PlayerState, updatePlayerState } from './player-state-service';

const PLAYLIST_PRELOAD_SIZE = 10;
const STATION_ADVANCE_INTERVAL = 500; // ms to check if song is over

export class SongScheduler {
  private stationId: string;
  private state: Omit<PlayerState, 'playlist'> | null = null;
  private playlist: SongMetadata[] = [];
  private allSongs: SongMetadata[] = [];
  private history: string[] = []; // Keep track of recently played song IDs
  private timer: NodeJS.Timeout | null = null;
  private nextSongIndex = 0;

  constructor(stationId: string) {
    this.stationId = stationId;
    console.log(`[${stationId}] SongScheduler initialized.`);
  }

  public async start() {
    console.log(`[${this.stationId}] Starting scheduler...`);
    await this.loadAllSongs();
    if (this.allSongs.length === 0) {
        console.error(`[${this.stationId}] No songs available in the library. Scheduler cannot start.`);
        return;
    }
    this.fillPlaylist();
    this.advanceToNextSong();
    this.startTimer();
    console.log(`[${this.stationId}] Scheduler started successfully.`);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log(`[${this.stationId}] Scheduler stopped.`);
    }
  }

  private async loadAllSongs() {
    try {
        this.allSongs = await getAvailableSongs();
        // Sort songs by title to ensure a consistent order
        this.allSongs.sort((a, b) => a.title.localeCompare(b.title));
        console.log(`[${this.stationId}] Loaded and sorted ${this.allSongs.length} songs into memory.`);
    } catch(error) {
        console.error(`[${this.stationId}] FATAL: Could not load songs from database.`, error);
        this.allSongs = [];
    }
  }

  private fillPlaylist() {
    if (this.allSongs.length === 0) return;

    while (this.playlist.length < PLAYLIST_PRELOAD_SIZE) {
        // If we've reached the end of the song list, loop back to the beginning
        if (this.nextSongIndex >= this.allSongs.length) {
            this.nextSongIndex = 0;
            console.log(`[${this.stationId}] Reached end of master playlist, looping back.`);
        }
        
        const nextSongToAdd = this.allSongs[this.nextSongIndex];
        
        // Check if the song is already in the playlist to avoid duplicates
        if (!this.playlist.some(song => song.id === nextSongToAdd.id)) {
             this.playlist.push(nextSongToAdd);
        }
        this.nextSongIndex++;
    }
    console.log(`[${this.stationId}] Playlist filled. Current length: ${this.playlist.length}`);
  }
  
  private advanceToNextSong() {
    if (this.playlist.length === 0) {
        this.fillPlaylist();
        if (this.playlist.length === 0) {
            console.error(`[${this.stationId}] CRITICAL: Cannot advance, playlist is empty even after refill attempt.`);
            this.state = null; // Stop playback
            return;
        }
    }

    const nextSong = this.playlist.shift()!;
    this.state = {
        currentSong: nextSong,
        isPlaying: true,
        songStartedAt: Date.now(),
    };

    console.log(`[${this.stationId}] Advancing to next song: "${nextSong.title}" by ${nextSong.artist}`);
    
    this.broadcastState();
    incrementStreamCount(nextSong.id); // Increment play count

    // Refill playlist if it's getting low
    if (this.playlist.length < PLAYLIST_PRELOAD_SIZE / 2) {
        this.fillPlaylist();
    }
  }

  private startTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), STATION_ADVANCE_INTERVAL);
  }

  private tick() {
    if (!this.state || !this.state.isPlaying) {
      return;
    }

    const song = this.state.currentSong;
    // Default duration to 3 minutes if not present
    const durationMs = (song.duration || 180) * 1000; 
    const elapsedMs = Date.now() - this.state.songStartedAt;

    if (elapsedMs >= durationMs) {
      this.advanceToNextSong();
    }
  }

  private broadcastState() {
    if (!this.state) {
        console.warn(`[${this.stationId}] Cannot broadcast state, no current state available.`);
        return;
    }
    const fullState: PlayerState = {
        ...this.state,
        playlist: this.playlist,
    };
    updatePlayerState(this.stationId, fullState);
  }
}
