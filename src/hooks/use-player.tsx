
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { PlayerState } from '@/services/player-state-service';
import { onPlayerStateChange } from '@/services/player-state-service.client';
import { useAuth } from './use-auth';
import { isSongFavorite, toggleFavoriteSong, SongMetadata } from '@/services/music-service';
import { skipSong as skipSongFlow } from '@/ai/flows/skip-song-flow';
import { useToast } from './use-toast';

interface PlayerContextType {
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    isMuted: boolean;
    nowPlaying: SongMetadata | null;
    toggleMute: () => void;
    togglePlay: () => void;
    isLiked: boolean;
    toggleLike: () => void;
    upNext: SongMetadata[];
    skipSong: () => void;
    isSkipping: boolean;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const { user } = useAuth();
    const { toast } = useToast();
    
    // Simplified state management with a single playlist and current index
    const [playlist, setPlaylist] = useState<SongMetadata[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isSkipping, setIsSkipping] = useState(false);
    
    const audioRef = useRef<HTMLAudioElement>(null);
    const stationId = 'monroe'; // Hardcoded for now

    const nowPlaying = playlist[currentIndex] || null;
    const upNext = playlist.slice(currentIndex + 1, currentIndex + 4);

    const playNextSong = useCallback(() => {
        const nextIndex = currentIndex + 1;
        if (nextIndex < playlist.length) {
            setCurrentIndex(nextIndex);
            // The useEffect hook will handle playing the new song
        } else {
            console.log("End of playlist. Waiting for scheduler to provide more songs.");
            // In a real app, you might want to fetch more songs here or loop.
            // For now, it will wait for the next Firestore update.
        }
    }, [currentIndex, playlist.length]);
    
    // Effect to play the song when currentIndex changes
    useEffect(() => {
        if (nowPlaying && audioRef.current) {
            audioRef.current.src = `/api/stream?songPath=${encodeURIComponent(nowPlaying.songPath)}&t=${Date.now()}`;
            audioRef.current.load();
            audioRef.current.play().catch(e => {
                console.warn("Autoplay was prevented. User may need to interact first.", e);
                setIsPlaying(false);
            });
        }
    }, [currentIndex, nowPlaying]);

    const skipSong = useCallback(async () => {
        if (isSkipping) return;
        setIsSkipping(true);
        playNextSong();
        
        try {
            await skipSongFlow({ stationId });
        } catch (error) {
            console.error("Failed to log skip command:", error);
        } finally {
            setTimeout(() => setIsSkipping(false), 1000);
        }
    }, [isSkipping, playNextSong, stationId]);

    const togglePlay = useCallback(() => {
        if (!audioRef.current || !nowPlaying) return;
        if (audioRef.current.paused) {
            audioRef.current.play().catch(e => console.error("Play error:", e));
        } else {
            audioRef.current.pause();
        }
    }, [nowPlaying]);

    // Initial load from Firestore
    useEffect(() => {
        const unsubscribe = onPlayerStateChange(stationId, (newState) => {
            if (newState && newState.currentSong) {
                // Construct a full playlist from the state only on initial load or if playlist is empty
                if (playlist.length === 0) {
                    const fullPlaylist = [newState.currentSong, ...(newState.playlist || [])];
                    setPlaylist(fullPlaylist);
                    setCurrentIndex(0);
                }
                setError(null);
            } else {
                setError("Station is currently offline.");
                 if (audioRef.current) {
                    audioRef.current.pause();
                    audioRef.current.src = '';
                }
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [stationId, playlist.length]);

    // Fetch favorite status
    useEffect(() => {
        if (nowPlaying?.id && user) {
            isSongFavorite(user.uid, nowPlaying.id).then(setIsLiked);
        } else {
            setIsLiked(false);
        }
    }, [nowPlaying?.id, user]);
    
    const toggleLike = useCallback(async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Login Required', description: 'You must be logged in to like songs.' });
            return;
        }
        if (!nowPlaying?.id) return;
        try {
            const newLikedState = await toggleFavoriteSong(user.uid, nowPlaying.id);
            setIsLiked(newLikedState);
        } catch (error) {
            console.error("Failed to toggle like:", error);
        }
    }, [user, nowPlaying?.id, toast]);

    const toggleMute = () => {
        setIsMuted(prev => {
            if(audioRef.current) audioRef.current.muted = !prev;
            return !prev;
        });
    };
    
    return (
        <PlayerContext.Provider value={{ 
            isLoading,
            error,
            isPlaying,
            isMuted,
            nowPlaying,
            toggleMute,
            togglePlay,
            isLiked,
            toggleLike,
            upNext,
            skipSong,
            isSkipping
        }}>
            {children}
            {/* Conditionally render audio element to prevent silent failures with undefined src */}
            {playlist[currentIndex] && (
                 <audio 
                  ref={audioRef}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={playNextSong}
                  onError={(e) => {
                      console.error("Audio Element Error:", e);
                      setError("The audio stream could not be loaded.");
                  }}
                  crossOrigin="anonymous"
                  preload="auto"
                />
            )}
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
