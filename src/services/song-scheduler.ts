
import { getAvailableSongs } from './music-service.server';
import { SongMetadata, incrementStreamCount } from './music-service';
import { PlayerState, updatePlayerState } from './player-state-service';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, Timestamp, Unsubscribe } from 'firebase/firestore';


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
  private history: string[] = []; // Keep track of recently played song IDs
  private timer: NodeJS.Timeout | null = null;
  private nextSongIndex = 0;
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
    this.listenForCommands(); // Start listening for commands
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
   * Skips the current song and shuffles the remaining playlist.
   */
  public skipSong() {
    console.log(`[${this.stationId}] Executing skip song command.`);
    // Randomize the current playlist
    this.playlist = shuffle(this.playlist);
    console.log(`[${this.stationId}] Playlist shuffled due to skip.`);
    // Immediately advance to the next song
    this.advanceToNextSong();
  }


  private listenForCommands() {
    if (this.commandListenerUnsubscribe) {
        console.warn(`[${this.stationId}] Command listener already attached.`);
        return;
    }
    const commandsRef = collection(db, 'stationCommands', this.stationId, 'commands');
    // Listen for any command created after the scheduler has started.
    // By not specifying a 'where' clause, we get all documents and handle them.
    const q = query(commandsRef, where("createdAt", ">", Timestamp.now()));

    this.commandListenerUnsubscribe = onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
                const commandData = change.doc.data();
                console.log(`[${this.stationId}] Received command:`, commandData.command);
                if (commandData.command === 'skip') {
                    this.skipSong();
                }
                // We don't delete commands, Firestore TTL policies should be used in production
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
        // Sort songs by title to ensure a consistent initial order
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
        // Broadcast a 'stopped' state if possible, though updatePlayerState expects a PlayerState
        // For simplicity, we'll just not update, the client will eventually time out.
        return;
    }
    const fullState: PlayerState = {
        ...this.state,
        playlist: this.playlist,
    };
    updatePlayerState(this.stationId, fullState);
  }
}
