
"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, Radio, Heart, Loader2, AlertCircle } from "lucide-react";
import { getSongs, SongMetadata, toggleFavoriteSong, isSongFavorite } from "@/services/music-service";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export default function LivePlayer() {
  const [songs, setSongs] = useState<SongMetadata[]>([]);
  const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isFavoriteLoading, setIsFavoriteLoading] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Effect to fetch initial songs
  useEffect(() => {
    const fetchSongs = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const fetchedSongs = await getSongs();
        if (fetchedSongs.length === 0) {
          setError("No songs in library. Please upload songs via the admin page.");
          toast({
            variant: "destructive",
            title: "No songs in library",
            description: "Please upload songs on the admin upload page.",
          });
        } else {
          setSongs(fetchedSongs);
          // Set a random song initially
          setCurrentSong(fetchedSongs[Math.floor(Math.random() * fetchedSongs.length)]);
        }
      } catch (e) {
        console.error("Failed to fetch songs:", e);
        setError("Could not fetch song library. Check backend permissions.");
        toast({
            variant: "destructive",
            title: "Failed to load music",
            description: "Could not fetch song library. Check Firestore rules.",
        });
      } finally {
        setIsLoading(false);
      }
    };
    fetchSongs();
  }, [toast]);

  // Effect to handle audio playback logic
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      if (isPlaying) {
        audio.play().catch(e => {
          console.error("Audio play failed:", e);
          toast({ variant: 'destructive', title: 'Playback Error', description: 'Could not play audio.'})
          setIsPlaying(false);
        });
      } else {
        audio.pause();
      }
    }
  }, [isPlaying, currentSong, toast]);


  // Effect to check favorite status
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

  const playNextSong = (shouldKeepPlaying: boolean) => {
    if (songs.length > 0) {
        let nextSong;
        do {
            const randomIndex = Math.floor(Math.random() * songs.length);
            nextSong = songs[randomIndex];
        } while (songs.length > 1 && nextSong.id === currentSong?.id);
        
        setCurrentSong(nextSong);
        setProgress(0);
        setIsPlaying(shouldKeepPlaying);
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
  
  const handleFavoriteClick = async () => {
    if (!user || !currentSong) {
        toast({ variant: 'destructive', title: 'Please log in', description: 'You must be logged in to favorite songs.'});
        return;
    }
    setIsFavoriteLoading(true);
    try {
        const newFavoriteStatus = await toggleFavoriteSong(user.uid, currentSong.id);
        setIsFavorited(newFavoriteStatus);
        toast({
            title: newFavoriteStatus ? "Added to favorites" : "Removed from favorites",
        });
    } catch (e) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not update favorites.'});
    } finally {
        setIsFavoriteLoading(false);
    }
  }

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const floored = Math.floor(seconds);
    const min = Math.floor(floored / 60);
    const sec = floored % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const renderPlayerState = () => {
    if (isLoading) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Loading station...</p></div>;
    }
    if (error || !currentSong) {
        return <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2">{error || "Station is offline"}</p></div>;
    }
    
    const duration = audioRef.current?.duration ?? 0;
    const currentTime = audioRef.current?.currentTime ?? 0;

    return (
      <div className="flex flex-col md:flex-row gap-6">
          {/* This is the crucial change: Only render the audio element when we have a valid song URL */}
          {currentSong && currentSong.url && (
              <audio 
                ref={audioRef}
                key={currentSong.id} 
                src={currentSong.url} 
                crossOrigin="anonymous" 
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleSongEnd}
                onLoadedData={() => {
                  if (isPlaying) {
                    audioRef.current?.play().catch(console.error);
                  }
                }}
              />
          )}
          <Image
            src={`https://picsum.photos/seed/${currentSong.id}/300/300`}
            data-ai-hint="abstract album"
            alt="Album Art"
            width={200}
            height={200}
            className="rounded-lg aspect-square object-cover self-center md:self-start"
          />
          <div className="flex flex-col flex-1 justify-between gap-4 min-h-[200px]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-primary font-semibold">
                    <Radio className="w-4 h-4" />
                    <span>LIVE BROADCAST</span>
                </div>
                <Button variant="ghost" size="icon" onClick={handleFavoriteClick} disabled={isFavoriteLoading || !user}>
                    {isFavoriteLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Heart className={cn("w-5 h-5", isFavorited ? "fill-red-500 text-red-500" : "text-muted-foreground")} />}
                </Button>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">{currentSong.title}</h2>
              <p className="text-lg text-muted-foreground">by {currentSong.artist}</p>
            </div>
            
            <div className="flex flex-col gap-3">
              <Slider value={[progress]} max={100} step={1} onValueChange={(value) => {
                  if(audioRef.current && !isNaN(audioRef.current.duration)) {
                      audioRef.current.currentTime = (value[0] / 100) * audioRef.current.duration;
                  }
              }}/>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => playNextSong(isPlaying)} disabled={songs.length <= 1}>
                  <SkipBack className="w-6 h-6" />
                </Button>
                <Button 
                  size="lg" 
                  className="rounded-full w-16 h-16 bg-primary hover:bg-primary/90" 
                  onClick={() => setIsPlaying(!isPlaying)}
                  disabled={isLoading || !!error}
                >
                  {isPlaying ? <Pause className="w-8 h-8 fill-primary-foreground" /> : <Play className="w-8 h-8 fill-primary-foreground ml-1" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => playNextSong(isPlaying)} disabled={songs.length <= 1}>
                  <SkipForward className="w-6 h-6" />
                </Button>
            </div>
        </div>
      </div>
    )
  }

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6">
        {renderPlayerState()}
      </CardContent>
    </Card>
  );
}
