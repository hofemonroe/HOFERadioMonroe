
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { isSongFavorite, SongMetadata, toggleFavoriteSong, incrementStreamCount } from '@/services/music-service';
import { useToast } from './use-toast';
import { LivePlayerState, onPlayerStateChange, advanceToNextSong, getLivePlayerState } from '@/services/player-state-service';
import { Timestamp } from 'firebase/firestore';

interface PlayerContextType {
    currentSong: SongMetadata | null;
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    progress: number;
    isFavorited: boolean;
    isFavoriteLoading: boolean;
    isMuted: boolean;
    audioRef: React.RefObject<HTMLAudioElement>;
    togglePlay: () => void;
    toggleMute: () => void;
    handleFavoriteClick: () => Promise<void>;
    handleSeek: (value: number) => void;
    formatTime: (seconds: number) => string;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const [playerState, setPlayerState] = useState<LivePlayerState | null>(null);
    const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
    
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

    // -- SYNCHRONIZED PLAYER STATE LOGIC --

    useEffect(() => {
        const handleStateChange = (newState: LivePlayerState | null) => {
            setIsLoading(false);
            if (!newState || !newState.currentSong) {
                setError("Station is currently offline.");
                setCurrentSong(null);
                setPlayerState(null);
                if (isPlaying) setIsPlaying(false);
                return;
            }
            
            setError(null);
            
            const isNewSong = currentSong?.id !== newState.currentSong.id;

            if (isNewSong) {
                hasIncrementedStreamCount.current = false;
            }
            
            setPlayerState(newState);
            setCurrentSong(newState.currentSong);
            songStartedAtRef.current = newState.startedAt;
            
            if (isNewSong) {
                if (audioRef.current) {
                    audioRef.current.src = newState.currentSong.url;
                    audioRef.current.load(); // Important: load the new source
                }
                if (isPlaying) {
                    // If the player was already playing, try to play the new song
                    audioRef.current?.play().catch(e => console.error("Autoplay failed for new song:", e));
                }
            }
        };

        const unsubscribe = onPlayerStateChange(handleStateChange, (err) => {
            console.error("Firestore listener error:", err);
            setError("Connection to radio station lost.");
            setIsLoading(false);
        });

        // Fetch initial state in case the listener takes time
        getLivePlayerState().then(handleStateChange).catch(e => {
             setError("Could not connect to station.");
             setIsLoading(false);
        });


        return () => unsubscribe();
    }, [currentSong?.id, isPlaying]);
    
    // -- AUDIO PLAYBACK & CONTROLS --
    
    const togglePlay = () => {
      if (currentSong && !error) {
          const audioElement = audioRef.current;
          if (!audioElement) return;

          if (audioElement.paused) {
            audioElement.play().then(() => setIsPlaying(true)).catch(e => console.error("Play error:", e));
          } else {
            audioElement.pause();
            setIsPlaying(false);
          }
      }
    };
    
     const toggleMute = () => {
        if(audioRef.current) {
            audioRef.current.muted = !audioRef.current.muted;
            setIsMuted(audioRef.current.muted);
        }
    };

    const handleTimeUpdate = () => {
        const audioElement = audioRef.current;
        if (!audioElement || !songStartedAtRef.current) return;

        const serverStartTime = songStartedAtRef.current.toDate().getTime();
        const now = Date.now();
        const elapsed = (now - serverStartTime) / 1000;
        
        // Sync if the difference is significant to avoid stutter, but allow seeking.
        // The check against duration prevents trying to sync to a time beyond the song's length.
        if (audioElement.duration && Math.abs(elapsed - audioElement.currentTime) > 2 && elapsed < audioElement.duration) {
             audioElement.currentTime = elapsed;
        }

        const duration = audioElement.duration;
        const value = (audioElement.currentTime / duration) * 100;
        setProgress(isNaN(value) ? 0 : value);

        // Increment stream count once the song is ~50% played.
        if (currentSong && !hasIncrementedStreamCount.current && audioElement.currentTime > duration / 2) {
            incrementStreamCount(currentSong.id);
            hasIncrementedStreamCount.current = true;
        }
    };

    const handleSongEnd = () => {
        // The first client to finish the song will advance it for everyone
        if (currentSong) {
            // Stream count is now handled mid-song
            advanceToNextSong(currentSong.id);
        }
    };

    const handleSeek = (value: number) => {
      const audioElement = audioRef.current;
      if (audioElement && !isNaN(audioElement.duration)) {
        audioElement.currentTime = (value / 100) * audioElement.duration;
      }
    };
    
    const formatTime = (seconds: number) => {
        if (isNaN(seconds) || seconds < 0) return '0:00';
        const floored = Math.floor(seconds);
        const min = Math.floor(floored / 60);
        const sec = floored % 60;
        return `${min}:${sec < 10 ? '0' : ''}${sec}`;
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
            
             // Optimistically update the song's like count in the local state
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
            currentSong,
            isLoading,
            error,
            isPlaying,
            isMuted,
            progress,
            isFavorited,
            isFavoriteLoading,
            audioRef,
            togglePlay,
            toggleMute,
            handleFavoriteClick,
            handleSeek,
            formatTime,
        }}>
            {children}
            <audio 
              ref={audioRef}
              src={currentSong?.url} 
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
