
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from 'react';

// === CONFIGURATION ==========================================================
// IMPORTANT: Replace these with your actual Icecast stream and status URLs.
const ICECAST_STREAM_URL = "http://streaming.radio.co/s8fa1d6b05/listen";
const ICECAST_STATUS_URL = "https://public.radio.co/stations/s8fa1d6b05/status";
const METADATA_REFRESH_INTERVAL = 5000; // 5 seconds
// ============================================================================


interface NowPlaying {
    title: string | null;
    artist: string | null;
    artwork: string | null;
}

interface PlayerContextType {
    nowPlaying: NowPlaying | null;
    isLoading: boolean;
    error: string | null;
    isPlaying: boolean;
    isMuted: boolean;
    toggleMute: () => void;
    audioRef: React.RefObject<HTMLAudioElement>;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
    const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

    const audioRef = useRef<HTMLAudioElement>(null);
    const hasStartedPlayback = useRef(false);

    const fetchMetadata = useCallback(async () => {
        try {
            const response = await fetch(ICECAST_STATUS_URL);
            if (!response.ok) {
                throw new Error(`Failed to fetch status: ${response.statusText}`);
            }
            const data = await response.json();
            
            const [artist, title] = data.current_track.title.split(' - ');
            
            setNowPlaying({
                title: title || data.current_track.title,
                artist: artist || 'Live Mix',
                artwork: data.current_track.artwork_url_large || null,
            });
            setError(null);
        } catch (err) {
            console.error("Error fetching Icecast metadata:", err);
            setError("Could not load song details. The stream may be offline.");
            setNowPlaying(prev => prev || { title: 'Live Stream', artist: 'HOFE Radio', artwork: null });
        } finally {
            setIsLoading(false);
        }
    }, []);

    const startPlayback = useCallback(() => {
        if (audioRef.current && !hasStartedPlayback.current) {
            console.log("Attempting to start audio playback...");
            audioRef.current.src = ICECAST_STREAM_URL;
            audioRef.current.load();
            audioRef.current.play().then(() => {
                console.log("Audio playback started successfully.");
                hasStartedPlayback.current = true;
            }).catch(e => {
                console.warn("Autoplay was prevented. User interaction is required.", e);
                // The browser will block this until the user clicks somewhere.
                // We'll unmute and try again on the first interaction.
                setIsMuted(true);
            });
        }
    }, []);
    
    // Effect to start playback on first user interaction
    useEffect(() => {
        const handleFirstInteraction = () => {
            if (audioRef.current && audioRef.current.paused) {
                 console.log("User interaction detected, trying to play audio.");
                 audioRef.current.play().catch(e => console.error("Could not play after interaction", e));
            }
            if (isMuted) {
                setIsMuted(false);
            }
            window.removeEventListener('click', handleFirstInteraction, true);
            window.removeEventListener('keydown', handleFirstInteraction, true);
        };
        
        window.addEventListener('click', handleFirstInteraction, true);
        window.addEventListener('keydown', handleFirstInteraction, true);

        return () => {
            window.removeEventListener('click', handleFirstInteraction, true);
            window.removeEventListener('keydown', handleFirstInteraction, true);
        };
    }, [isMuted]);


    useEffect(() => {
        fetchMetadata(); // Fetch metadata on initial load
        startPlayback(); // Attempt to start playback immediately

        const metadataInterval = setInterval(fetchMetadata, METADATA_REFRESH_INTERVAL);
        
        return () => {
            clearInterval(metadataInterval);
        };
    }, [fetchMetadata, startPlayback]);

    const toggleMute = () => {
        setIsMuted(prev => !prev);
    };
    
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.muted = isMuted;
        }
    }, [isMuted]);

    return (
        <PlayerContext.Provider value={{ 
            nowPlaying,
            isLoading,
            error,
            isPlaying,
            isMuted,
            toggleMute,
            audioRef,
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
