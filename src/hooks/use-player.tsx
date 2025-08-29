
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { SongMetadata, getSongsByIds, isSongFavorite, toggleFavoriteSong } from '@/services/music-service';
import { LivePlayerState, onPlayerStateChange } from '@/services/player-state-service';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';
import { useRouter } from 'next/navigation';

interface PlayerContextType {
    stationId: string | null;
    setStationId: (id: string | null) => void;
    currentSong: SongMetadata | null;
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    progress: number;
    audioRef: React.RefObject<HTMLAudioElement>;
    isMuted: boolean;
    upNextQueue: SongMetadata[];
    isCurrentSongLiked: boolean;
    toggleLike: () => void;
    isLikeActionPending: boolean;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const [stationId, setStationId] = useState<string | null>('monroe');
    const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
    const [upNextQueue, setUpNextQueue] = useState<SongMetadata[]>([]);
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    
    const [isCurrentSongLiked, setIsCurrentSongLiked] = useState(false);
    const [isLikeActionPending, setIsLikeActionPending] = useState(false);
    
    const { user } = useAuth();
    const { toast } = useToast();
    const router = useRouter();

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const songStartedAtRef = useRef<Timestamp | null>(null);
    const interactionRef = useRef(false);

    const playAudio = useCallback(async () => {
        if (audioRef.current && audioRef.current.paused && audioRef.current.src) {
            try {
                await audioRef.current.play();
            } catch (e) {
                console.warn("Autoplay was prevented by browser:", e);
            }
        }
    }, []);

    // Effect for handling the first user interaction to enable autoplay
    useEffect(() => {
        const handleFirstInteraction = () => {
            if (!interactionRef.current) {
                console.log("User interaction detected. Enabling audio.");
                interactionRef.current = true;
                if (audioRef.current) audioRef.current.muted = false;
                playAudio();
            }
            window.removeEventListener('click', handleFirstInteraction, true);
            window.removeEventListener('keydown', handleFirstInteraction, true);
            window.removeEventListener('touchstart', handleFirstInteraction, true);
        };
        
        window.addEventListener('click', handleFirstInteraction, true);
        window.addEventListener('keydown', handleFirstInteraction, true);
        window.addEventListener('touchstart', handleFirstInteraction, true);

        return () => {
            window.removeEventListener('click', handleFirstInteraction, true);
            window.removeEventListener('keydown', handleFirstInteraction, true);
            window.removeEventListener('touchstart', handleFirstInteraction, true);
        }
    }, [playAudio]);

    // Check favorite status when song or user changes
    useEffect(() => {
        const checkFavorite = async () => {
            if (user && currentSong) {
                setIsLikeActionPending(true);
                const isFav = await isSongFavorite(user.uid, currentSong.id);
                setIsCurrentSongLiked(isFav);
                setIsLikeActionPending(false);
            } else {
                setIsCurrentSongLiked(false);
            }
        };
        checkFavorite();
    }, [currentSong, user]);


    const toggleLike = async () => {
        if (!user) {
            toast({
                title: "Login to Like Songs",
                description: "You need an account to save your favorite music.",
                variant: 'destructive',
            });
            router.push('/login');
            return;
        }
        if (!currentSong || isLikeActionPending) return;

        setIsLikeActionPending(true);
        try {
            const nowLiked = !isCurrentSongLiked;
            setIsCurrentSongLiked(nowLiked);
            setCurrentSong(prev => prev ? ({ ...prev, likeCount: (prev.likeCount || 0) + (nowLiked ? 1 : -1) }) : null);

            await toggleFavoriteSong(user.uid, currentSong.id);
        } catch (error) {
            console.error("Failed to toggle like:", error);
            // Revert UI on error
            setIsCurrentSongLiked(prev => !prev);
             setCurrentSong(prev => prev ? ({ ...prev, likeCount: (prev.likeCount || 0) + (isCurrentSongLiked ? -1 : 1) }) : null);
            toast({ variant: 'destructive', title: "Error", description: "Could not update your likes." });
        } finally {
            setIsLikeActionPending(false);
        }
    };


    // Effect for subscribing to live player state changes
    useEffect(() => {
        if (!stationId) {
            setIsLoading(false);
            setCurrentSong(null);
            setUpNextQueue([]);
            setError(null);
            if(audioRef.current) audioRef.current.src = "";
            return;
        }

        setIsLoading(true);
        setError(null);

        const handleStateChange = async (newState: LivePlayerState | null) => {
            setIsLoading(false);

            if (!newState || !newState.currentSongId || !newState.currentSong) {
                setError(`Station "${stationId}" is offline or starting up...`);
                setCurrentSong(null);
                setUpNextQueue([]);
                if (audioRef.current) audioRef.current.src = "";
                return;
            }
            
            setError(null);
            
            const isNewSong = currentSong?.id !== newState.currentSongId;
            
            setCurrentSong(newState.currentSong);
            songStartedAtRef.current = newState.startedAt;

            if (newState.upNextQueue && newState.upNextQueue.length > 0) {
                const songs = await getSongsByIds(newState.upNextQueue);
                setUpNextQueue(songs);
            } else {
                setUpNextQueue([]);
            }
            
            if (isNewSong && audioRef.current) {
                audioRef.current.src = newState.currentSong.url;
                setProgress(0);
                if (interactionRef.current) {
                    playAudio();
                }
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
        
        return () => unsubscribe();
    }, [stationId, currentSong?.id, playAudio]);
    

    const handleTimeUpdate = () => {
        const audioElement = audioRef.current;
        if (!audioElement || !audioElement.src || !currentSong || !audioElement.duration || isNaN(audioElement.duration)) return;
        
        let currentTime = audioElement.currentTime;
        let duration = audioElement.duration;
        
        // Sync with server time if needed
        if (songStartedAtRef.current) {
            const serverStartTime = songStartedAtRef.current.toDate().getTime();
            const now = Date.now();
            const elapsed = (now - serverStartTime) / 1000;
            
            // If client is off by more than 2.5s, resync
            if (Math.abs(elapsed - currentTime) > 2.5 && elapsed < duration) {
                console.log(`Resyncing audio: Client was at ${currentTime.toFixed(2)}s, Server is at ${elapsed.toFixed(2)}s. Difference is ${Math.abs(elapsed - currentTime).toFixed(2)}s.`);
                audioElement.currentTime = elapsed;
                currentTime = elapsed;
            }
        }
        
        if (duration > 0) {
            const value = (currentTime / duration) * 100;
            setProgress(isNaN(value) ? 0 : value);
        }
    };
    
     useEffect(() => {
        if (audioRef.current) {
            audioRef.current.muted = isMuted;
        }
    }, [isMuted]);

    return (
        <PlayerContext.Provider value={{ 
            stationId,
            setStationId,
            currentSong,
            isLoading,
            error,
            isPlaying,
            progress,
            audioRef,
            isMuted,
            upNextQueue,
            isCurrentSongLiked,
            toggleLike,
            isLikeActionPending
        }}>
            {children}
            <audio 
              ref={audioRef}
              crossOrigin="anonymous" 
              onTimeUpdate={handleTimeUpdate}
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
