
'use server';

import { getAvailableSongs } from './music-service.server';
import { SongMetadata, incrementStreamCount } from './music-service';
import { PlayerState, updatePlayerState } from './player-state-service';

const PLAYLIST_PRELOAD_SIZE = 10;
const STATION_ADVANCE_INTERVAL = 500; // ms to check if song is over

// Fisher-Yates shuffle algorithm
function shuffle<T>(array: T[]): T[] {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

export class SongScheduler {
  private stationId: string;
  private state: Omit<PlayerState, 'playlist'> | null = null;
  private playlist: SongMetadata[] = [];
  private allSongs: SongMetadata[] = [];
  private history: string[] = []; // Keep track of recently played song IDs
  private timer: NodeJS.Timeout | null = null;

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
        console.log(`[${this.stationId}] Loaded ${this.allSongs.length} songs into memory.`);
    } catch(error) {
        console.error(`[${this.stationId}] FATAL: Could not load songs from database.`, error);
        this.allSongs = [];
    }
  }

  private fillPlaylist() {
    if (this.allSongs.length === 0) return;
    
    // Get songs that are not in the recent history
    const eligibleSongs = this.allSongs.filter(song => !this.history.includes(song.id));

    // If all songs have been played recently, clear history to avoid getting stuck
    if (eligibleSongs.length < PLAYLIST_PRELOAD_SIZE) {
        console.log(`[${this.stationId}] All songs have been played recently. Resetting history.`);
        this.history = [];
    }

    const songsToShuffle = eligibleSongs.length > 0 ? eligibleSongs : [...this.allSongs];
    const shuffled = shuffle(songsToShuffle);
    
    // Add new songs to the playlist until it reaches the desired size
    while (this.playlist.length < PLAYLIST_PRELOAD_SIZE && shuffled.length > 0) {
        this.playlist.push(shuffled.pop()!);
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

    // Add to history and keep history size limited to avoid memory issues
    this.history.push(nextSong.id);
    if (this.history.length > this.allSongs.length / 2) {
        this.history.shift();
    }
    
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

    if (elapsedMs >= durationMs - 1500) { // Check 1.5 seconds before theoretical end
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
