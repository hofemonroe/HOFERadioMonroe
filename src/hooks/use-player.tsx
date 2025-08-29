
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { isSongFavorite, SongMetadata, toggleFavoriteSong, incrementStreamCount, getSongsByIds } from '@/services/music-service';
import { useToast } from './use-toast';
import { LivePlayerState, onPlayerStateChange, getLivePlayerState, advanceToNextSong } from '@/services/player-state-service';
import { Timestamp } from 'firebase/firestore';
import { DjDrop, getDjDrops } from '@/services/dj-drop-service';

interface PlayerContextType {
    stationId: string | null;
    setStationId: (id: string | null) => void;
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
    const [stationId, setStationId] = useState<string | null>('monroe');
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
    const liveStateRef = useRef<LivePlayerState | null>(null);
    const djDropsRef = useRef<DjDrop[]>([]);
    const djDropAudioRef = useRef<HTMLAudioElement | null>(null);
    const songAfterDropRef = useRef<SongMetadata | null>(null);

    const currentSong = onDemandSong || liveCurrentSong;
    
    useEffect(() => {
        // Fetch DJ drops once on mount
        getDjDrops().then(drops => {
            djDropsRef.current = drops;
        }).catch(err => console.error("Failed to fetch DJ drops:", err));
    }, []);

    const playAudio = useCallback(async (audioEl: HTMLAudioElement, src: string) => {
        audioEl.src = src;
        audioEl.load();
        try {
            await audioEl.play();
        } catch (e) {
            console.warn("Autoplay was prevented.", e);
            setIsPlaying(false);
        }
    }, []);

    const returnToLive = useCallback(() => {
        const audio = audioRef.current;
        if (!audio || !liveCurrentSong) {
             setOnDemandSong(null);
             // Trigger a re-sync
             setStationId(s => s ? s + '' : null);
             return;
        };

        setOnDemandSong(null);
        audio.pause();
        
        const liveState = liveStateRef.current;
        let startTime = 0;
        if (liveState && liveState.startedAt) {
            const elapsed = (Date.now() - liveState.startedAt.toDate().getTime()) / 1000;
             if (liveCurrentSong.duration && elapsed < liveCurrentSong.duration) {
                startTime = elapsed;
            }
        }
        
        playAudio(audio, liveCurrentSong.url).then(() => {
            if (startTime > 0) audio.currentTime = startTime;
        });

    }, [liveCurrentSong, playAudio]);

    const playSongAfterDrop = useCallback(() => {
        if (songAfterDropRef.current && audioRef.current) {
            setLiveCurrentSong(songAfterDropRef.current);
            playAudio(audioRef.current, songAfterDropRef.current.url);
            songAfterDropRef.current = null;
        }
    }, [playAudio]);

    useEffect(() => {
        const dropAudio = new Audio();
        dropAudio.addEventListener('ended', playSongAfterDrop);
        djDropAudioRef.current = dropAudio;
        return () => {
            dropAudio.removeEventListener('ended', playSongAfterDrop);
        }
    }, [playSongAfterDrop]);

    const handleSongEnd = useCallback(() => {
        if (onDemandSong) {
            setIsPlaying(false);
            setProgress(100);
            returnToLive();
        }
    }, [onDemandSong, returnToLive]);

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

    const playSongNow = (song: SongMetadata) => {
        if (!audioRef.current) return;
        
        audioRef.current.pause();
        
        setOnDemandSong(song);
        hasIncrementedStreamCount.current = false;
        playAudio(audioRef.current, song.url);
        audioRef.current.currentTime = 0;
        toast({ title: "Now Playing", description: `${song.title} by ${song.artist}` });
    };

    useEffect(() => {
        if (!stationId || onDemandSong) {
            setIsLoading(false);
            if(audioRef.current && !onDemandSong) audioRef.current.pause();
            if(!onDemandSong) {
                setLiveCurrentSong(null);
                setUpNextSongs([]);
                setError(null);
            }
            return;
        }

        setIsLoading(true);
        setError(null);

        const handleStateChange = async (newState: LivePlayerState | null) => {
            liveStateRef.current = newState;
            setIsLoading(false);

            if (!newState || !newState.currentSongId) {
                setError(`Station "${stationId}" is offline or starting up...`);
                setLiveCurrentSong(null);
                setUpNextSongs([]);
                return;
            }
            
            setError(null);
            
            const isNewSong = liveCurrentSong?.id !== newState.currentSongId;
            
            if (isNewSong) {
                hasIncrementedStreamCount.current = false;
                const songData = await getSongsByIds([newState.currentSongId]);
                const newLiveSong = songData[0] || null;

                if (newLiveSong) {
                    const shouldPlayDrop = djDropsRef.current.length > 0 && Math.random() < 0.3; // 30% chance
                    if (shouldPlayDrop) {
                        const randomDrop = djDropsRef.current[Math.floor(Math.random() * djDropsRef.current.length)];
                        songAfterDropRef.current = newLiveSong;
                        setLiveCurrentSong(null); // Show loading/transition state
                        
                        if (audioRef.current) audioRef.current.pause();

                        if (djDropAudioRef.current) {
                            playAudio(djDropAudioRef.current, randomDrop.url);
                        }

                    } else {
                       setLiveCurrentSong(newLiveSong);
                       if (audioRef.current && !onDemandSong) {
                           playAudio(audioRef.current, newLiveSong.url);
                       }
                    }
                } else if (!newLiveSong) {
                     setError(`Could not load current song. Waiting for next track...`);
                }
            }

            songStartedAtRef.current = newState.startedAt;

            if (newState.upNextQueue && newState.upNextQueue.length > 0) {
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
    }, [stationId, onDemandSong, isPlaying, playAudio, liveCurrentSong]);
    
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
            const serverStartTime = songStartedAtRef.current.toDate().getTime();
            const now = Date.now();
            const elapsed = (now - serverStartTime) / 1000;
            
            if (duration && Math.abs(elapsed - currentTime) > 2.5 && elapsed < duration) {
                audioElement.currentTime = elapsed;
                currentTime = elapsed;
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
        // Seeking is only allowed for on-demand songs.
        if (!audio || !audio.duration || !onDemandSong) return;

        isSeekingRef.current = true;
        if (seekTimeoutRef.current) {
            clearTimeout(seekTimeoutRef.current);
        }

        const newTime = (value / 100) * audio.duration;
        audio.currentTime = newTime;
        setProgress(value);

        seekTimeoutRef.current = setTimeout(() => {
            isSeekingRef.current = false;
        }, 500);
    };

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
