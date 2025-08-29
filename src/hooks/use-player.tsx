
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { PlayerState } from '@/services/player-state-service';
import { onPlayerStateChange } from '@/services/player-state-service.client';
import { useAuth } from './use-auth';
import { isSongFavorite, toggleFavoriteSong, SongMetadata, getSongURL } from '@/services/music-service';
import { skipSong as skipSongFlow } from '@/ai/flows/skip-song-flow';
import { useToast } from './use-toast';

interface PlayerContextType {
    playerState: PlayerState | null;
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    isMuted: boolean;
    nowPlaying: SongMetadata | null;
    toggleMute: () => void;
    togglePlay: () => void;
    audioRef: React.RefObject<HTMLAudioElement>;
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
    const [playerState, setPlayerState] = useState<PlayerState | null>(null);
    const [upNext, setUpNext] = useState<SongMetadata[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isSkipping, setIsSkipping] = useState(false);
    const hasInteracted = useRef(false);

    const audioRef = useRef<HTMLAudioElement>(null);
    const stationId = 'monroe'; // Hardcoded for now
    
    const nowPlaying = playerState?.currentSong ?? null;
    
    const togglePlay = useCallback(() => {
        if (!audioRef.current) return;
        
        if (audioRef.current.paused) {
            audioRef.current.play().catch(e => console.error("Play error:", e));
        } else {
            audioRef.current.pause();
        }
        hasInteracted.current = true;
    }, []);

    const skipSong = useCallback(async () => {
        setIsSkipping(true);
        try {
            await skipSongFlow({ stationId });
            // The onPlayerStateChange listener will handle the UI update
        } catch (error) {
            console.error("Failed to skip song:", error);
            toast({
                variant: 'destructive',
                title: 'Skip Failed',
                description: 'Could not skip to the next song. Please try again.',
            });
        } finally {
            // Add a small delay to prevent spamming the skip button
            setTimeout(() => setIsSkipping(false), 1000);
        }
    }, [stationId, toast]);


    useEffect(() => {
        // Set the audio source once and for all
        if (audioRef.current && !audioRef.current.src) {
            audioRef.current.src = `/api/stream?stationId=${stationId}`;
            audioRef.current.load();
        }

        const unsubscribe = onPlayerStateChange(stationId, async (newState) => {
            if (newState) {
                const hasSongChanged = playerState?.currentSong?.id !== newState.currentSong?.id;

                setPlayerState(newState);
                setUpNext(newState.playlist ? newState.playlist.slice(0, 3) : []);
                
                if (hasSongChanged && audioRef.current) {
                    console.log(`[Player] Song changed to: ${newState.currentSong.title}. Reloading stream.`);
                    // Reload the stream to get the new song
                    audioRef.current.load();
                }

                if (audioRef.current && newState.isPlaying && hasInteracted.current) {
                    if (audioRef.current.paused) {
                        console.log("State is playing and user has interacted, attempting to play.");
                        audioRef.current.play().catch(e => console.warn("Autoplay was prevented:", e));
                    }
                } else if (audioRef.current && !newState.isPlaying) {
                    audioRef.current.pause();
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
    }, [stationId, playerState?.currentSong?.id]); // Re-run if stationId changes.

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
            toast({
                variant: 'destructive',
                title: 'Login Required',
                description: 'You must be logged in to like songs.',
            });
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
    
    // One-time interaction handler
    const handleInteraction = useCallback(() => {
        if (hasInteracted.current) return;
        hasInteracted.current = true;
        console.log("User has interacted with the page.");
        if (audioRef.current && audioRef.current.paused && isPlaying) {
             audioRef.current.play().catch(e => console.warn("Autoplay was prevented on interaction:", e));
        }
    }, [isPlaying]);

    useEffect(() => {
        window.addEventListener('click', handleInteraction, { once: true });
        window.addEventListener('keydown', handleInteraction, { once: true });
        window.addEventListener('touchstart', handleInteraction, { once: true });
        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
            window.removeEventListener('touchstart', handleInteraction);
        }
    }, [handleInteraction]);

    return (
        <PlayerContext.Provider value={{ 
            playerState,
            isLoading,
            error,
            isPlaying,
            isMuted,
            nowPlaying,
            toggleMute,
            togglePlay,
            audioRef,
            isLiked,
            toggleLike,
            upNext,
            skipSong,
            isSkipping
        }}>
            {children}
            <audio 
              ref={audioRef}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={(e) => {
                  console.error("Audio Element Error:", e);
                  setError("The audio stream could not be loaded.");
              }}
              crossOrigin="anonymous"
              preload="auto"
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
