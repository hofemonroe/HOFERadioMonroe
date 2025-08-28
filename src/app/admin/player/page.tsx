
"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, SkipForward, Radio, Play, Pause, AlertCircle, Volume2, VolumeX } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { onPlayerStateChange, advanceToNextSong, LivePlayerState } from '@/services/player-state-service';
import { Slider } from '@/components/ui/slider';
import { Timestamp } from 'firebase/firestore';

const ADMIN_EMAIL = "admin@hofe.radio";

const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const floored = Math.floor(seconds);
    const min = Math.floor(floored / 60);
    const sec = floored % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
};

export default function AdminPlayerPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [playerState, setPlayerState] = useState<LivePlayerState | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSkipping, setIsSkipping] = useState(false);
    
    // Local player state for admin monitoring
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    
    const songStartedAtRef = useRef<Timestamp | null>(null);

    useEffect(() => {
        if (!authLoading) {
            if (!user || user.email !== ADMIN_EMAIL) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            } else {
                const unsubscribe = onPlayerStateChange("monroe", (newState) => {
                    setIsLoading(false);
                    setError(null);

                    if (!newState || !newState.currentSong) {
                         setError("Station is currently offline.");
                         setPlayerState(null);
                         if (audioRef.current) audioRef.current.src = "";
                         return;
                    }

                    const isNewSong = playerState?.currentSong?.id !== newState.currentSong.id;
                    setPlayerState(newState);
                    songStartedAtRef.current = newState.startedAt;
                    
                    if (isNewSong && audioRef.current) {
                        audioRef.current.src = newState.currentSong.url;
                        if(isPlaying) {
                            audioRef.current.play().catch(e => console.warn("Autoplay was prevented", e));
                        }
                    }

                }, (err) => {
                    console.error("Failed to listen to player state", err);
                    toast({ variant: 'destructive', title: 'Error', description: 'Could not connect to live player state.' });
                    setError("Could not connect to live player state.");
                    setIsLoading(false);
                });
                return () => unsubscribe();
            }
        }
    }, [user, authLoading, router, toast, isPlaying, playerState]);
    
    const handleTimeUpdate = () => {
        const audioElement = audioRef.current;
        if (!audioElement || !songStartedAtRef.current) return;

        const duration = audioElement.duration;
        if (isNaN(duration) || duration === 0) return;

        const serverStartTime = songStartedAtRef.current.toDate().getTime();
        const now = Date.now();
        const elapsed = (now - serverStartTime) / 1000;
        
        // Sync if the difference is significant
        if (Math.abs(elapsed - audioElement.currentTime) > 2 && elapsed < duration) {
             audioElement.currentTime = elapsed;
        }

        const value = (audioElement.currentTime / duration) * 100;
        setProgress(isNaN(value) ? 0 : value);
    };

    const handleSkip = async () => {
        setIsSkipping(true);
        try {
            await advanceToNextSong(playerState?.currentSong?.id);
            toast({ title: 'Success', description: 'Skipped to the next song for all listeners.' });
        } catch (error) {
            console.error("Failed to skip song", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not skip song.' });
        } finally {
            setIsSkipping(false);
        }
    }
    
    const togglePlay = () => {
        const audioElement = audioRef.current;
        if (!audioElement) return;

        if (audioElement.paused) {
            // Re-sync before playing
            if (songStartedAtRef.current) {
                const elapsed = (Date.now() - songStartedAtRef.current.toDate().getTime()) / 1000;
                if (audioElement.duration && elapsed < audioElement.duration) {
                    audioElement.currentTime = elapsed;
                }
            }
            audioElement.play().catch(e => console.error("Play error:", e));
        } else {
            audioElement.pause();
        }
        setIsPlaying(!isPlaying);
    };

    const toggleMute = () => {
        if(audioRef.current) {
            audioRef.current.muted = !audioRef.current.muted;
            setIsMuted(audioRef.current.muted);
        }
    };


    if (authLoading || isLoading || !user || user.email !== ADMIN_EMAIL) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    const song = playerState?.currentSong;
    const currentTime = audioRef.current?.currentTime ?? 0;
    const duration = audioRef.current?.duration ?? song?.duration ?? 0;

    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1 container mx-auto p-4 md:p-8">
                <audio ref={audioRef} onTimeUpdate={handleTimeUpdate} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)}/>
                <Card className="max-w-md mx-auto">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-2xl">
                            <Radio className="w-6 h-6" />
                            Live Player Control
                        </CardTitle>
                        <CardDescription>Monitor the live broadcast and control the active playlist.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <h3 className="text-center text-muted-foreground font-semibold tracking-wider">NOW PLAYING</h3>
                             {error && (
                                <div className="flex flex-col items-center justify-center h-48 text-destructive">
                                    <AlertCircle className="w-8 h-8"/>
                                    <p className="mt-2 text-center">{error}</p>
                                </div>
                            )}

                             {song && !error && (
                                <div className="space-y-4">
                                    <Image 
                                        src={song.artistImageUrl || `https://picsum.photos/seed/${song.id}/200/200`}
                                        alt={song.artist}
                                        width={200}
                                        height={200}
                                        className="rounded-md object-cover object-top shadow-lg mx-auto aspect-square"
                                    />
                                    <div className="text-center">
                                        <p className="font-bold text-2xl">{song.title}</p>
                                        <p className="text-muted-foreground text-lg">{song.artist}</p>
                                    </div>
                                    <div className="space-y-2">
                                         <Slider value={[progress]} max={100} step={1} disabled />
                                         <div className="flex justify-between text-xs text-muted-foreground">
                                             <span>{formatTime(currentTime)}</span>
                                             <span>{formatTime(duration)}</span>
                                         </div>
                                    </div>
                                    <div className="flex items-center justify-center gap-4">
                                        <Button variant="ghost" size="icon" onClick={toggleMute}>
                                            {isMuted ? <VolumeX className="w-5 h-5"/> : <Volume2 className="w-5 h-5"/>}
                                        </Button>
                                         <Button size="icon" className="w-12 h-12 rounded-full" onClick={togglePlay}>
                                            {isPlaying ? <Pause className="w-6 h-6"/> : <Play className="w-6 h-6 ml-1"/>}
                                        </Button>
                                        <div className="w-10 h-10" />
                                    </div>
                                </div>
                            )}

                             {!song && !error && (
                                <div className="flex flex-col items-center justify-center h-48">
                                    <Loader2 className="w-8 h-8 animate-spin" />
                                    <p className="text-muted-foreground mt-2">Waiting for station to start...</p>
                                </div>
                            )}

                            <Button onClick={handleSkip} disabled={isSkipping || !song} size="lg" className="w-full !mt-6">
                                {isSkipping ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <SkipForward className="mr-2 h-4 w-4" />}
                                Skip to Next Song
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
