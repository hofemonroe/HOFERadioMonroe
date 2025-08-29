
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { PlayerState } from '@/services/player-state-service';
import { onPlayerStateChange } from '@/services/player-state-service.client';
import { useAuth } from './use-auth';
import { isSongFavorite, toggleFavoriteSong, SongMetadata } from '@/services/music-service';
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
    const [nowPlaying, setNowPlaying] = useState<SongMetadata | null>(null);
    const [upNext, setUpNext] = useState<SongMetadata[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isSkipping, setIsSkipping] = useState(false);
    
    const audioRef = useRef<HTMLAudioElement>(null);
    const stationId = 'monroe'; // Hardcoded for now
    
    const playNextSong = useCallback(() => {
        if (upNext.length > 0) {
            const nextSong = upNext[0];
            const remainingPlaylist = upNext.slice(1);
            
            // Promote the nowPlaying song to the end of the new playlist for continuous play
            const newPlaylist = nowPlaying ? [...remainingPlaylist, nowPlaying] : remainingPlaylist;

            setNowPlaying(nextSong);
            setUpNext(newPlaylist);
            
            if (audioRef.current) {
                audioRef.current.src = `/api/stream?songPath=${encodeURIComponent(nextSong.songPath)}&t=${Date.now()}`;
                audioRef.current.load();
                audioRef.current.play().catch(e => console.warn("Autoplay was prevented:", e));
            }
        } else {
            console.log("End of playlist.");
            setIsPlaying(false);
        }
    }, [upNext, nowPlaying]);


    const skipSong = useCallback(async () => {
        setIsSkipping(true);
        // Immediately play the next song on the client
        playNextSong();
        
        // Notify the backend asynchronously for logging/analytics
        try {
            await skipSongFlow({ stationId });
        } catch (error) {
            console.error("Failed to log skip command:", error);
            // Non-critical error, no need to bother the user with a toast
        } finally {
            // Add a small delay to prevent spamming the skip button
            setTimeout(() => setIsSkipping(false), 1000);
        }
    }, [stationId, playNextSong]);
    

    const togglePlay = useCallback(() => {
        if (!audioRef.current || !nowPlaying) return;
        
        if (audioRef.current.paused) {
            audioRef.current.play().catch(e => console.error("Play error:", e));
        } else {
            audioRef.current.pause();
        }
    }, [nowPlaying]);


    useEffect(() => {
        const unsubscribe = onPlayerStateChange(stationId, (newState) => {
            if (newState && newState.currentSong) {
                // This hook now only sets the initial state from Firestore
                if (!nowPlaying) {
                    setPlayerState(newState);
                    setNowPlaying(newState.currentSong);
                    setUpNext(newState.playlist || []);

                     if (audioRef.current) {
                        const initialSongPath = newState.currentSong.songPath;
                        audioRef.current.src = `/api/stream?songPath=${encodeURIComponent(initialSongPath)}&t=${Date.now()}`;
                    }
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
    }, [stationId, nowPlaying]); // Rerun only if stationId changes or nowPlaying is initially null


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
              onEnded={playNextSong} // Use the ended event to advance the playlist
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
