
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { getSongs, isSongFavorite, SongMetadata, toggleFavoriteSong, incrementStreamCount } from '@/services/music-service';
import { useToast } from './use-toast';

interface PlayerContextType {
    songs: SongMetadata[];
    currentSong: SongMetadata | null;
    upNextSongs: SongMetadata[];
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    progress: number;
    isFavorited: boolean;
    isFavoriteLoading: boolean;
    audioRef: React.RefObject<HTMLAudioElement>;
    togglePlay: () => void;
    playNextSong: (songEnded?: boolean) => void;
    handleFavoriteClick: () => Promise<void>;
    handleSeek: (value: number) => void;
    formatTime: (seconds: number) => string;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const [songs, setSongs] = useState<SongMetadata[]>([]);
    const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
    const [upNextSongs, setUpNextSongs] = useState<SongMetadata[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isFavorited, setIsFavorited] = useState(false);
    const [isFavoriteLoading, setIsFavoriteLoading] = useState(false);

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const { user } = useAuth();
    const { toast } = useToast();

    // -- SONG FETCHING & QUEUE LOGIC --

    const getNextUniqueSong = useCallback((existingSongs: (SongMetadata | null)[]) => {
        const existingIds = new Set(existingSongs.map(s => s?.id).filter(Boolean));
        let availableSongs = songs.filter(s => !existingIds.has(s.id));
        
        // If all songs have been played recently, reset the pool but still avoid picking the same song twice in a row
        if (availableSongs.length === 0) {
            availableSongs = songs.filter(s => s.id !== currentSong?.id);
        }
        if (availableSongs.length === 0) {
             return songs[0] || null; // Fallback if there's only one song
        }

        return availableSongs[Math.floor(Math.random() * availableSongs.length)];
    }, [songs, currentSong]);


    const playNextSong = useCallback((songEnded: boolean = false) => {
        if (songEnded && currentSong) {
            incrementStreamCount(currentSong.id);
        }

        if (upNextSongs.length > 0) {
            const nextSong = upNextSongs[0];
            const remainingUpNext = upNextSongs.slice(1);
            
            // Add a new random song to the end of the queue
            const newUpNextSong = getNextUniqueSong([nextSong, ...remainingUpNext]);
            const newQueue = [...remainingUpNext];
            if (newUpNextSong) {
                newQueue.push(newUpNextSong);
            }
            
            setCurrentSong(nextSong);
            setUpNextSongs(newQueue);
        } else if (songs.length > 0) {
            // This case handles when the queue is empty
            const nextSong = getNextUniqueSong([currentSong]);
            setCurrentSong(nextSong);
        }
    }, [upNextSongs, songs, currentSong, getNextUniqueSong]);
    
    useEffect(() => {
        const fetchSongs = async () => {
          setIsLoading(true);
          setError(null);
          try {
            const fetchedSongs = await getSongs();
            if (fetchedSongs.length === 0) {
              setError("No songs in library. Please upload songs via the admin page.");
              setSongs([]);
            } else {
                setSongs(fetchedSongs);
                // Initialize player with a random song and up next queue
                const shuffled = [...fetchedSongs].sort(() => 0.5 - Math.random());
                const initialSong = shuffled.pop() || null;
                setCurrentSong(initialSong);
    
                const initialUpNext = shuffled.slice(0, 3);
                setUpNextSongs(initialUpNext);
            }
          } catch (e) {
            console.error("Failed to fetch songs:", e);
            setError("Could not fetch song library. Check backend permissions.");
          } finally {
            setIsLoading(false);
          }
        };
        fetchSongs();
    }, []);

    // -- AUDIO PLAYBACK & CONTROLS --

    useEffect(() => {
        const audioElement = audioRef.current;
        if (!audioElement) return;

        if (isPlaying) {
            audioElement.play().catch(console.error);
        } else {
            audioElement.pause();
        }
    }, [isPlaying, currentSong]);
    
    const togglePlay = () => {
      if (currentSong) {
        setIsPlaying(!isPlaying);
      }
    };
    
    const handleTimeUpdate = () => {
        if (audioRef.current) {
            const value = (audioRef.current.currentTime / audioRef.current.duration) * 100;
            setProgress(isNaN(value) ? 0 : value);
        }
    };

    const handleSongEnd = () => {
        playNextSong(true);
    };

    const handleSeek = (value: number) => {
      if (audioRef.current && !isNaN(audioRef.current.duration)) {
        audioRef.current.currentTime = (value / 100) * audioRef.current.duration;
      }
    };
    
    const formatTime = (seconds: number) => {
        if (isNaN(seconds)) return '0:00';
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
            songs,
            currentSong,
            upNextSongs,
            isLoading,
            error,
            isPlaying,
            progress,
            isFavorited,
            isFavoriteLoading,
            audioRef,
            togglePlay,
            playNextSong,
            handleFavoriteClick,
            handleSeek,
            formatTime,
        }}>
            {children}
            {/* The single audio element for the entire app */}
            <audio 
              ref={audioRef}
              key={currentSong?.id}
              src={currentSong?.url} 
              crossOrigin="anonymous" 
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleSongEnd}
              onCanPlay={() => {
                  if (isPlaying) {
                      audioRef.current?.play().catch(console.error);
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
