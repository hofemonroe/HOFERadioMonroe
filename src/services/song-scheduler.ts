
import { getAvailableSongs } from './music-service.server';
import { SongMetadata, incrementStreamCount } from './music-service';
import { PlayerState, updatePlayerState } from './player-state-service';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, Unsubscribe } from 'firebase/firestore';


const PLAYLIST_PRELOAD_SIZE = 10;
const STATION_ADVANCE_INTERVAL = 500; // ms to check if song is over

// In-memory store for scheduler instances
const schedulerInstances = new Map<string, SongScheduler>();

/**
 * Retrieves the scheduler instance for a given station.
 * @param stationId The ID of the station.
 * @returns The SongScheduler instance, or undefined if not found.
 */
export function getScheduler(stationId: string): SongScheduler | undefined {
    return schedulerInstances.get(stationId);
}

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
  private nextSongIndex = 0;
  private timer: NodeJS.Timeout | null = null;
  private commandListenerUnsubscribe: Unsubscribe | null = null;
  private isStarted = false;

  constructor(stationId: string) {
    this.stationId = stationId;
     // Stop any existing scheduler for this station before creating a new one.
    if (schedulerInstances.has(this.stationId)) {
        console.warn(`[${this.stationId}] Replacing existing scheduler instance.`);
        schedulerInstances.get(this.stationId)?.stop();
    }
    schedulerInstances.set(this.stationId, this);
    console.log(`[${this.stationId}] SongScheduler initialized.`);
  }

  public async start() {
    if (this.isStarted) {
        console.warn(`[${this.stationId}] Scheduler already started. Ignoring request.`);
        return;
    }
    this.isStarted = true;
    
    console.log(`[${this.stationId}] Starting scheduler...`);
    await this.loadAllSongs();
    if (this.allSongs.length === 0) {
        console.error(`[${this.stationId}] No songs available in the library. Scheduler cannot start.`);
        return;
    }
    this.fillPlaylist();
    this.advanceToNextSong();
    this.startTimer();
    this.listenForCommands(); // Start listening for commands
    console.log(`[${this.stationId}] Scheduler started successfully.`);
  }

  public stop() {
    this.isStarted = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.commandListenerUnsubscribe) {
        this.commandListenerUnsubscribe();
        this.commandListenerUnsubscribe = null;
    }
    schedulerInstances.delete(this.stationId);
    console.log(`[${this.stationId}] Scheduler stopped.`);
  }

  /**
   * Skips the current song and plays the next one in the playlist.
   */
  public skipSong() {
    console.log(`[${this.stationId}] Executing skip song command.`);
    // Immediately advance to the next song without shuffling.
    // The playlist will maintain its order.
    this.advanceToNextSong();
  }
  
  public getCurrentState(): PlayerState | null {
      if (!this.state) return null;
      return {
          ...this.state,
          playlist: this.playlist.slice(0, 3) // Return only the next 3 songs for the UI
      };
  }


  private listenForCommands() {
    if (this.commandListenerUnsubscribe) {
        console.warn(`[${this.stationId}] Command listener already attached.`);
        return;
    }
    const commandsRef = collection(db, 'stationCommands', this.stationId, 'commands');
    
    // Listen to all new documents added to the collection.
    const q = query(commandsRef);

    this.commandListenerUnsubscribe = onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
                const commandData = change.doc.data();
                console.log(`[${this.stationId}] Received command:`, commandData.command);
                if (commandData.command === 'skip') {
                    this.skipSong();
                }
            }
        });
    }, (error) => {
        console.error(`[${this.stationId}] Error listening for commands:`, error);
    });
    console.log(`[${this.stationId}] Now listening for commands in Firestore.`);
  }


  private async loadAllSongs() {
    try {
        this.allSongs = await getAvailableSongs();
        // Shuffle the master list of songs ONCE on startup for variety.
        this.allSongs = shuffle(this.allSongs);
        console.log(`[${this.stationId}] Loaded and shuffled ${this.allSongs.length} songs into memory.`);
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
            this.broadcastState();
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
        console.warn(`[${this.stationId}] Cannot broadcast state, no current state available. Station likely offline.`);
        updatePlayerState(this.stationId, null); // Explicitly set to null for offline status
        return;
    }
    const fullState: PlayerState = {
        ...this.state,
        playlist: this.playlist.slice(0, 3), // Only send the next 3 songs
    };
    updatePlayerState(this.stationId, fullState);
  }
}
