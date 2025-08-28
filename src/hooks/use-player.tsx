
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
    upNextSongs: SongMetadata[];
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    progress: number;
    isFavorited: boolean;
    isFavoriteLoading: boolean;
    isMuted: boolean;
    audioRef: React.RefObject<HTMLAudioElement>;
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
    const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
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
             // Re-sync before playing
            if (songStartedAtRef.current) {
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
    }, [toast]);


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

    const handleSongEnd = useCallback(async () => {
        if (stationId) {
            try {
                await advanceToNextSong(stationId);
            } catch (error) {
                console.error("Failed to advance to next song automatically", error);
                setError("Could not advance to the next song.");
            }
        }
    }, [stationId]);


    // Main player state synchronization logic
    useEffect(() => {
        if (!stationId) {
            setIsLoading(false);
            if(audioRef.current) audioRef.current.pause();
            setCurrentSong(null);
            setUpNextSongs([]);
            setError(null);
            return;
        }

        setIsLoading(true);
        setError(null);

        const handleStateChange = async (newState: LivePlayerState | null) => {
            setIsLoading(false);

            if (!newState || !newState.currentSongId) {
                console.log(`No state for station ${stationId}, attempting to start...`);
                setError(`Station "${stationId}" is starting up...`);
                if (stationId) advanceToNextSong(stationId); // Attempt to start the station.
                setCurrentSong(null);
                setUpNextSongs([]);
                return;
            }
            
            setError(null);
            
            const isNewSong = currentSong?.id !== newState.currentSongId;
            
            // Fetch current song details
            const songData = await getSongsByIds([newState.currentSongId]);
            const newCurrentSong = songData[0] || null;

            if (isNewSong) {
                hasIncrementedStreamCount.current = false;
            }
            
            setCurrentSong(newCurrentSong);
            songStartedAtRef.current = newState.startedAt;

            // Fetch up next songs details
            if (newState.upNextQueue && newState.upNextQueue.length > 0) {
                const upNextData = await getSongsByIds(newState.upNextQueue.slice(0, 3));
                setUpNextSongs(upNextData);
            } else {
                setUpNextSongs([]);
            }
            
            if (isNewSong && audioRef.current && newCurrentSong) {
                audioRef.current.src = newCurrentSong.url;
                audioRef.current.load(); // Important to load new src
                if (interactionRef.current && !audioRef.current.paused) {
                    audioRef.current.play().catch(e => {
                        console.warn("Autoplay was prevented by the browser.");
                        setIsPlaying(false);
                    });
                }
            } else if (!newCurrentSong) {
                 console.log(`Current song ${newState.currentSongId} not found, advancing.`);
                 setError(`Could not load current song. Advancing playlist...`);
                 if (stationId) advanceToNextSong(stationId);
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
        
        // Fetch initial state as well
        getLivePlayerState(stationId).then(handleStateChange).catch(e => {
             console.error(`Failed to get initial state for ${stationId}:`, e);
             setError("Could not connect to station.");
             setIsLoading(false);
        });

        return () => unsubscribe();
    }, [stationId, currentSong?.id]); // Re-run effect if stationId changes
    
    // -- AUDIO PLAYBACK & CONTROLS --
    
     const toggleMute = () => {
        if(audioRef.current) {
            audioRef.current.muted = !audioRef.current.muted;
            setIsMuted(audioRef.current.muted);
        }
    };

    const handleTimeUpdate = () => {
        const audioElement = audioRef.current;
        if (!audioElement || !songStartedAtRef.current || !audioElement.src) return;

        // If user is seeking, don't auto-sync
        if (isSeekingRef.current) return;

        // Sync with server time
        const serverStartTime = songStartedAtRef.current.toDate().getTime();
        const now = Date.now();
        const elapsed = (now - serverStartTime) / 1000;
        
        if (audioElement.duration && Math.abs(elapsed - audioElement.currentTime) > 2.5 && elapsed < audioElement.duration) {
             audioElement.currentTime = elapsed;
        }

        const duration = audioElement.duration;
        const value = (audioElement.currentTime / duration) * 100;
        setProgress(isNaN(value) ? 0 : value);

        if (currentSong && !hasIncrementedStreamCount.current && audioElement.currentTime > 30) {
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

        // Immediately stop any resyncing
        isSeekingRef.current = true;
        if (seekTimeoutRef.current) {
            clearTimeout(seekTimeoutRef.current);
        }

        // Set the new time
        const newTime = (value / 100) * audio.duration;
        audio.currentTime = newTime;
        setProgress(value);

        // After a delay, re-enable syncing
        seekTimeoutRef.current = setTimeout(() => {
            isSeekingRef.current = false;
        }, 5000); // Resync after 5 seconds of inactivity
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
            
            const updatedSong = {
                ...currentSong,
                likeCount: (currentSong.likeCount || 0) + (newFavoriteStatus ? 1 : -1)
            };
            setCurrentSong(updatedSong);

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
            upNextSongs,
            isLoading,
            error,
            isPlaying,
            isMuted,
            progress,
            isFavorited,
            isFavoriteLoading,
            audioRef,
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
