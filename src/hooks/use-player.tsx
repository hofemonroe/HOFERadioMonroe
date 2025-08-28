
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { isSongFavorite, SongMetadata, toggleFavoriteSong, incrementStreamCount, getSongsByIds } from '@/services/music-service';
import { useToast } from './use-toast';
import { LivePlayerState, onPlayerStateChange, getLivePlayerState, advanceToNextSong } from '@/services/player-state-service';
import { Timestamp } from 'firebase/firestore';

interface PlayerContextType {
    stationId: string | null;
    setStationId: (id: string) => void;
    currentSong: SongMetadata | null;
    liveCurrentSong: SongMetadata | null;
    onDemandSong: SongMetadata | null;
    upNextSongs: SongMetadata[];
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    progress: number;
    isFavorited: boolean;
    isFavoriteLoading: boolean;
    isMuted: boolean;
    audioRef: React.RefObject<HTMLAudioElement>;
    playSongNow: (song: SongMetadata) => void;
    returnToLive: () => void;
    toggleMute: () => void;
    togglePlayPause: () => void;
    handleFavoriteClick: () => Promise<void>;
    handleSkip: () => Promise<void>;
    handleSeek: (value: number) => void;
    formatTime: (seconds: number) => string;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const [stationId, setStationId] = useState<string | null>(null);
    const [liveCurrentSong, setLiveCurrentSong] = useState<SongMetadata | null>(null);
    const [onDemandSong, setOnDemandSong] = useState<SongMetadata | null>(null);
    const [upNextSongs, setUpNextSongs] = useState<SongMetadata[]>([]);
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0);
    
    const [isFavorited, setIsFavorited] = useState(false);
    const [isFavoriteLoading, setIsFavoriteLoading] = useState(false);
    
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const { user } = useAuth();
    const { toast } = useToast();
    
    const songStartedAtRef = useRef<Timestamp | null>(null);
    const hasIncrementedStreamCount = useRef(false);
    const interactionRef = useRef(false);
    const isSeekingRef = useRef(false);
    const seekTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const currentSong = onDemandSong || liveCurrentSong;

    const returnToLive = useCallback(() => {
        if (!audioRef.current || !liveCurrentSong) {
             setOnDemandSong(null);
             // Re-trigger the main useEffect to connect to the station
             if (stationId) setStationId(s => s ? s + '' : null);
             return;
        };

        audioRef.current.pause();
        setOnDemandSong(null);
        audioRef.current.src = liveCurrentSong.url;
        audioRef.current.load();
        
        if (songStartedAtRef.current) {
            const elapsed = (Date.now() - songStartedAtRef.current.toDate().getTime()) / 1000;
             if (liveCurrentSong.duration && elapsed < liveCurrentSong.duration) {
                audioRef.current.currentTime = elapsed;
            }
        }
        
        if(isPlaying) {
          audioRef.current.play().catch(e => console.error("Return to live play error", e));
        }
    }, [liveCurrentSong, stationId, isPlaying]);


    const handleSongEnd = useCallback(async () => {
        // This is now only for on-demand songs. Live songs are advanced by the server.
        if (onDemandSong) {
            setIsPlaying(false);
            setProgress(100);
            returnToLive();
        }
    }, [onDemandSong, returnToLive]);


    // Effect to handle user interaction for autoplay
    useEffect(() => {
        const handleFirstInteraction = () => {
            interactionRef.current = true;
            if (audioRef.current && audioRef.current.paused && audioRef.current.src) {
                audioRef.current.play().catch(e => console.warn("Autoplay was prevented.", e));
            }
            window.removeEventListener('click', handleFirstInteraction, true);
            window.removeEventListener('keydown', handleFirstInteraction, true);
        };
        
        window.addEventListener('click', handleFirstInteraction, true);
        window.addEventListener('keydown', handleFirstInteraction, true);

        return () => {
            window.removeEventListener('click', handleFirstInteraction, true);
            window.removeEventListener('keydown', handleFirstInteraction, true);
        }
    }, []);

    const togglePlayPause = useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        
        if (audio.paused) {
             // Re-sync before playing if it's a live song
            if (!onDemandSong && songStartedAtRef.current) {
                const elapsed = (Date.now() - songStartedAtRef.current.toDate().getTime()) / 1000;
                if (audio.duration && elapsed < audio.duration) {
                    audio.currentTime = elapsed;
                }
            }
            audio.play().catch(e => {
                console.error("Play error:", e);
                toast({ variant: 'destructive', title: "Playback Error", description: "Could not play audio." });
            });
        } else {
            audio.pause();
        }
    }, [onDemandSong, toast]);


    const handleSkip = useCallback(async () => {
        if (stationId) {
            try {
                await advanceToNextSong(stationId);
            } catch (error) {
                console.error("Failed to skip song", error);
                toast({ variant: 'destructive', title: "Skip Failed", description: "Could not skip to the next song."})
            }
        }
    }, [stationId, toast]);

    // -- ON DEMAND PLAYBACK & CONTROLS --
    
    const playSongNow = (song: SongMetadata) => {
        if (!audioRef.current) return;
        
        // Pause live stream audio before switching
        if (isPlaying) {
            audioRef.current.pause();
        }
        
        setOnDemandSong(song);
        hasIncrementedStreamCount.current = false;
        audioRef.current.src = song.url;
        audioRef.current.currentTime = 0;
        audioRef.current.load();
        audioRef.current.play().catch(e => console.error("On-demand play error", e));
        toast({ title: "Now Playing", description: `${song.title} by ${song.artist}` });
    };

    // Main player state synchronization logic for live stream
    useEffect(() => {
        if (!stationId) {
            setIsLoading(false);
            if(audioRef.current && !onDemandSong) audioRef.current.pause();
            setLiveCurrentSong(null);
            setUpNextSongs([]);
            setError(null);
            return;
        }
        
        // If we are playing an on-demand song, don't mess with the audio source
        if(onDemandSong) return;

        setIsLoading(true);
        setError(null);

        const handleStateChange = async (newState: LivePlayerState | null) => {
            setIsLoading(false);

            if (!newState || !newState.currentSongId) {
                console.log(`No state for station ${stationId}, waiting for scheduler...`);
                setError(`Station "${stationId}" is offline or starting up...`);
                setLiveCurrentSong(null);
                setUpNextSongs([]);
                return;
            }
            
            setError(null);
            
            const isNewSong = liveCurrentSong?.id !== newState.currentSongId;
            
            // Only fetch song data if it's a new song to prevent redundant fetches
            if (isNewSong) {
                hasIncrementedStreamCount.current = false;
                const songData = await getSongsByIds([newState.currentSongId]);
                const newLiveSong = songData[0] || null;
                setLiveCurrentSong(newLiveSong);

                if (audioRef.current && newLiveSong && !onDemandSong) {
                    audioRef.current.src = newLiveSong.url;
                    audioRef.current.load();
                    if (interactionRef.current && !audioRef.current.paused) {
                        audioRef.current.play().catch(e => {
                            console.warn("Autoplay was prevented by the browser.");
                            setIsPlaying(false);
                        });
                    }
                } else if (!newLiveSong) {
                     console.log(`Current song ${newState.currentSongId} not found, scheduler will advance.`);
                     setError(`Could not load current song. Waiting for next track...`);
                }
            }

            songStartedAtRef.current = newState.startedAt;

            if (newState.upNextQueue && newState.upNextQueue.length > 0) {
                 // Check if the queue is different before fetching
                const currentQueueIds = upNextSongs.map(s => s.id).join(',');
                const newQueueIds = newState.upNextQueue.slice(0, 3).join(',');
                if(currentQueueIds !== newQueueIds) {
                    const upNextData = await getSongsByIds(newState.upNextQueue.slice(0, 3));
                    setUpNextSongs(upNextData);
                }
            } else {
                setUpNextSongs([]);
            }
        };

        const unsubscribe = onPlayerStateChange(
            stationId, 
            handleStateChange,
            (err) => {
                console.error(`Firestore listener error for station ${stationId}:`, err);
                setError("Connection to radio station lost.");
                setIsLoading(false);
            }
        );
        
        getLivePlayerState(stationId).then(handleStateChange).catch(e => {
             console.error(`Failed to get initial state for ${stationId}:`, e);
             setError("Could not connect to station.");
             setIsLoading(false);
        });

        return () => unsubscribe();
    }, [stationId, onDemandSong]);
    
     const toggleMute = () => {
        if(audioRef.current) {
            audioRef.current.muted = !audioRef.current.muted;
            setIsMuted(audioRef.current.muted);
        }
    };

    const handleTimeUpdate = () => {
        const audioElement = audioRef.current;
        if (!audioElement || !audioElement.src || isSeekingRef.current) return;
        
        let currentTime = audioElement.currentTime;
        let duration = audioElement.duration;
        
        if (!onDemandSong && songStartedAtRef.current) {
            // Live stream syncing logic
            const serverStartTime = songStartedAtRef.current.toDate().getTime();
            const now = Date.now();
            const elapsed = (now - serverStartTime) / 1000;
            
            if (duration && Math.abs(elapsed - currentTime) > 2.5 && elapsed < duration) {
                audioElement.currentTime = elapsed;
                currentTime = elapsed; // update for progress calculation
            }
        }
        
        if (duration > 0) {
            const value = (currentTime / duration) * 100;
            setProgress(isNaN(value) ? 0 : value);
        }

        if (currentSong && !hasIncrementedStreamCount.current && currentTime > 30) {
            incrementStreamCount(currentSong.id);
            hasIncrementedStreamCount.current = true;
        }
    };
    
    const formatTime = (seconds: number) => {
        if (isNaN(seconds) || seconds < 0) return '0:00';
        const floored = Math.floor(seconds);
        const min = Math.floor(floored / 60);
        const sec = floored % 60;
        return `${min}:${sec < 10 ? '0' : ''}${sec}`;
    };

    const handleSeek = (value: number) => {
        const audio = audioRef.current;
        if (!audio || !audio.duration) return;

        isSeekingRef.current = true;
        if (seekTimeoutRef.current) {
            clearTimeout(seekTimeoutRef.current);
        }

        const newTime = (value / 100) * audio.duration;
        audio.currentTime = newTime;
        setProgress(value);

        const timeoutDuration = onDemandSong ? 500 : 3000;
        seekTimeoutRef.current = setTimeout(() => {
            isSeekingRef.current = false;
        }, timeoutDuration);
    };


    // -- FAVORITES LOGIC --
    
    useEffect(() => {
        const checkFavorite = async () => {
          if (user && currentSong) {
            setIsFavoriteLoading(true);
            const favStatus = await isSongFavorite(user.uid, currentSong.id);
            setIsFavorited(favStatus);
            setIsFavoriteLoading(false);
          } else {
            setIsFavorited(false);
          }
        };
        checkFavorite();
    }, [currentSong, user]);
    
    const handleFavoriteClick = async () => {
        if (!user || !currentSong) return;
        setIsFavoriteLoading(true);
        try {
            const newFavoriteStatus = await toggleFavoriteSong(user.uid, currentSong.id);
            setIsFavorited(newFavoriteStatus);
            
            const songToUpdate = onDemandSong ? onDemandSong : liveCurrentSong;

            if (songToUpdate) {
                 const updatedSong = {
                    ...songToUpdate,
                    likeCount: (songToUpdate.likeCount || 0) + (newFavoriteStatus ? 1 : -1)
                };
                if (onDemandSong) {
                    setOnDemandSong(updatedSong);
                } else {
                    setLiveCurrentSong(updatedSong);
                }
            }

            toast({
                title: newFavoriteStatus ? "Added to favorites" : "Removed from favorites",
            });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not update favorites.'});
        } finally {
            setIsFavoriteLoading(false);
        }
    }


    return (
        <PlayerContext.Provider value={{ 
            stationId,
            setStationId,
            currentSong,
            liveCurrentSong,
            onDemandSong,
            upNextSongs,
            isLoading,
            error,
            isPlaying,
            isMuted,
            progress,
            isFavorited,
            isFavoriteLoading,
            audioRef,
            playSongNow,
            returnToLive,
            toggleMute,
            togglePlayPause,
            handleFavoriteClick,
            handleSkip,
            handleSeek,
            formatTime,
        }}>
            {children}
            <audio 
              ref={audioRef}
              crossOrigin="anonymous" 
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleSongEnd}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
        </PlayerContext.Provider>
    );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
