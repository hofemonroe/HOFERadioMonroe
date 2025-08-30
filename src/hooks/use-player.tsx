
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
    
    const [playlist, setPlaylist] = useState<SongMetadata[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isSkipping, setIsSkipping] = useState(false);
    const [isMounted, setIsMounted] = useState(false);
    
    const audioRef = useRef<HTMLAudioElement>(null);
    const stationId = 'monroe'; 

    const nowPlaying = playlist[currentIndex] || null;
    const upNext = playlist.slice(currentIndex + 1, currentIndex + 4);
    
    useEffect(() => {
        setIsMounted(true);
    }, []);

    const playNextSong = useCallback(() => {
        if (playlist.length === 0) {
            console.log("Playlist empty, cannot play next song.");
            return;
        }
        setCurrentIndex(prevIndex => (prevIndex + 1) % playlist.length);
        setIsPlaying(true);
    }, [playlist]);

    useEffect(() => {
        if (nowPlaying && audioRef.current) {
            const newSrc = `/api/stream?songPath=${encodeURIComponent(nowPlaying.songPath)}&t=${Date.now()}`;
            // Only change src if it's different to avoid re-loading
            if (decodeURIComponent(audioRef.current.src).includes(nowPlaying.songPath)) {
                if (isPlaying && audioRef.current.paused) {
                    audioRef.current.play().catch(e => {
                         console.warn("Autoplay was prevented on same track. User may need to interact first.", e);
                         setIsPlaying(false);
                    });
                }
                return;
            }

            audioRef.current.src = newSrc;
            audioRef.current.load();
            if (isPlaying) {
                audioRef.current.play().catch(e => {
                    console.warn("Autoplay was prevented. User may need to interact first.", e);
                    setIsPlaying(false);
                });
            }
        } else if (!nowPlaying && audioRef.current) {
            audioRef.current.pause();
            audioRef.current.src = '';
        }
    }, [nowPlaying, isPlaying]);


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
    }, [isSkipping, playNextSong]);

    const togglePlay = useCallback(() => {
        if (!audioRef.current || !nowPlaying) return;
        setIsPlaying(prevIsPlaying => {
            const shouldPlay = !prevIsPlaying;
            if (shouldPlay) {
                audioRef.current?.play().catch(e => {
                    console.error("Play error:", e)
                    return false;
                });
            } else {
                audioRef.current?.pause();
            }
            return shouldPlay;
        });
    }, [nowPlaying]);

    useEffect(() => {
        const unsubscribe = onPlayerStateChange(stationId, (newState) => {
            setIsLoading(false);
            if (newState && newState.currentSong) {
                const incomingId = newState.currentSong.id;
                const currentId = playlist[currentIndex]?.id;

                // Resync if the incoming song is different from the current one, OR if the playlist is empty
                if (incomingId !== currentId || playlist.length === 0) {
                    const fullPlaylist = [newState.currentSong, ...(newState.playlist || [])];
                    setPlaylist(fullPlaylist);
                    setCurrentIndex(0);
                    setError(null);
                }
            } else {
                 setError("Station is currently offline.");
                 setPlaylist([]);
                 setCurrentIndex(0);
                 if (audioRef.current) {
                    audioRef.current.pause();
                    audioRef.current.src = '';
                }
            }
        });
        return () => unsubscribe();
    }, [stationId, playlist, currentIndex]);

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
            toast({
                title: newLikedState ? 'Added to Favorites' : 'Removed from Favorites',
                description: `"${nowPlaying.title}" by ${nowPlaying.artist}`
            });
        } catch (error) {
            console.error("Failed to toggle like:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not update your favorites.' });
        }
    }, [user, nowPlaying, toast]);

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
            {isMounted && (
                 <audio 
                  ref={audioRef}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={playNextSong}
                  onError={(e) => {
                      console.error("Audio Element Error:", e);
                      setError("The audio stream could not be loaded. Skipping to next song.");
                      // Fallback to next track on error after a short delay
                      setTimeout(playNextSong, 1000); 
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
