
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { isSongFavorite, SongMetadata, toggleFavoriteSong, incrementStreamCount } from '@/services/music-service';
import { useToast } from './use-toast';
import { LivePlayerState, onPlayerStateChange, getLivePlayerState } from '@/services/player-state-service';
import { getNextSongInPlaylist, Playlist } from '@/services/playlist-service';
import { Timestamp } from 'firebase/firestore';

interface PlayerContextType {
    stationId: string | null;
    setStationId: (id: string) => void;
    currentSong: SongMetadata | null;
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    progress: number;
    isFavorited: boolean;
    isFavoriteLoading: boolean;
    isMuted: boolean;
    audioRef: React.RefObject<HTMLAudioElement>;
    toggleMute: () => void;
    handleFavoriteClick: () => Promise<void>;
    formatTime: (seconds: number) => string;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const [stationId, setStationId] = useState<string | null>(null);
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
    const isSeekingRef = useRef(false);
    const interactionRef = useRef(false);
    const stationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    
    const advanceToNextSong = async (currentStationId: string, finishedSongId?: string) => {
        try {
            const nextSong = await getNextSongInPlaylist(currentStationId, finishedSongId);
            if (nextSong) {
                 await setDoc(doc(db, 'playerState', currentStationId), {
                    currentSongId: nextSong.id,
                    startedAt: Timestamp.now(),
                 });
            } else {
                 console.warn(`No next song found for station ${currentStationId}. Playlist may have ended or is empty.`);
                 await setDoc(doc(db, 'playerState', currentStationId), {
                    currentSongId: null,
                    startedAt: Timestamp.now(),
                 });
            }
        } catch (e) {
            console.error(`Failed to advance to next song for station ${currentStationId}:`, e);
            setError(`Could not retrieve next song for ${currentStationId}.`);
        }
    };


    // Effect to handle user interaction for autoplay
    useEffect(() => {
        const handleFirstInteraction = () => {
            if (interactionRef.current) return;
            interactionRef.current = true;
            if (audioRef.current && audioRef.current.paused && audioRef.current.src) {
                 // We don't want to log a warning if the user hasn't selected a station yet.
                if (stationId) {
                    audioRef.current.play().catch(e => console.warn("Autoplay was prevented by the browser even after interaction.", e));
                }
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
    }, [stationId]);


    // -- SYNCHRONIZED PLAYER STATE LOGIC --
    useEffect(() => {
        if (!stationId) {
            setIsLoading(false);
            if(audioRef.current) audioRef.current.pause();
            setCurrentSong(null);
            setError(null);
            return;
        }

        setIsLoading(true);
        setError(null);
        setCurrentSong(null);
        if(audioRef.current) {
            audioRef.current.src = "";
            audioRef.current.pause();
        }

        const handleStateChange = (newState: LivePlayerState | null) => {
            if (stationTimeoutRef.current) clearTimeout(stationTimeoutRef.current);
            
            setIsLoading(false);
            if (!newState || !newState.currentSong) {
                setError(`Station "${stationId}" is currently offline. Trying to start it...`);
                setCurrentSong(null);
                setPlayerState(null);
                if (audioRef.current) audioRef.current.pause();
                
                // Attempt to start the station if it's offline
                advanceToNextSong(stationId);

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
            
            if (isNewSong && audioRef.current) {
                audioRef.current.src = newState.currentSong.url;
                audioRef.current.load();
                if (interactionRef.current) {
                    audioRef.current.play().catch(e => {
                        console.warn("Autoplay was prevented by the browser.");
                        setIsPlaying(false);
                    });
                }
            }
        };

        const unsubscribe = onPlayerStateChange(stationId, handleStateChange, (err) => {
            console.error(`Firestore listener error for station ${stationId}:`, err);
            setError("Connection to radio station lost.");
            setIsLoading(false);
        });
        
        // Fetch initial state
        getLivePlayerState(stationId).then(handleStateChange).catch(e => {
             setError("Could not connect to station.");
             setIsLoading(false);
        });

        return () => {
            unsubscribe();
             if (stationTimeoutRef.current) clearTimeout(stationTimeoutRef.current);
        }
    }, [stationId]);
    
    // -- AUDIO PLAYBACK & CONTROLS --
    
     const toggleMute = () => {
        if(audioRef.current) {
            audioRef.current.muted = !audioRef.current.muted;
            setIsMuted(audioRef.current.muted);
        }
    };

    const handleTimeUpdate = () => {
        const audioElement = audioRef.current;
        if (!audioElement || !songStartedAtRef.current || isSeekingRef.current) return;

        // Sync with server time
        const serverStartTime = songStartedAtRef.current.toDate().getTime();
        const now = Date.now();
        const elapsed = (now - serverStartTime) / 1000;
        
        if (audioElement.duration && Math.abs(elapsed - audioElement.currentTime) > 2.5 && elapsed < audioElement.duration) {
             audioElement.currentTime = elapsed;
        }

        if (interactionRef.current && audioElement.paused && audioElement.src && !isMuted) {
             audioElement.play().catch(e => {}); // Ignore play errors here as they are expected sometimes
        }

        const duration = audioElement.duration;
        const value = (audioElement.currentTime / duration) * 100;
        setProgress(isNaN(value) ? 0 : value);

        if (currentSong && !hasIncrementedStreamCount.current && duration > 0 && audioElement.currentTime > duration * 0.5) {
            incrementStreamCount(currentSong.id);
            hasIncrementedStreamCount.current = true;
        }
    };

    const handleSongEnd = () => {
        if (stationId) {
            advanceToNextSong(stationId, currentSong?.id);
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
            isLoading,
            error,
            isPlaying,
            isMuted,
            progress,
            isFavorited,
            isFavoriteLoading,
            audioRef,
            toggleMute,
            handleFavoriteClick,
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
              onCanPlay={() => {
                if (audioRef.current && audioRef.current.paused && interactionRef.current) {
                  audioRef.current.play().catch(e => {});
                }
              }}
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
