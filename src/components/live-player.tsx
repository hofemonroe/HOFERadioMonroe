
"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, Radio, Volume2, Heart, Loader2, AlertCircle } from "lucide-react";
import { getSongs, SongMetadata, toggleFavoriteSong } from "@/services/music-service";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import Link from "next/link";

type PlayerStatus = "loading" | "ready" | "playing" | "paused" | "error";

export default function LivePlayer() {
  const [songs, setSongs] = useState<SongMetadata[]>([]);
  const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [progress, setProgress] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const { user, loading: userLoading } = useAuth();

  useEffect(() => {
    const fetchSongs = async () => {
      try {
        const fetchedSongs = await getSongs(user?.uid);
        if (fetchedSongs.length === 0) {
          setStatus("error");
          toast({
            variant: "destructive",
            title: "No songs in library",
            description: "Please upload songs in the admin page.",
          });
          return;
        }
        setSongs(fetchedSongs);
        const randomSong = fetchedSongs[Math.floor(Math.random() * fetchedSongs.length)];
        setCurrentSong(randomSong);
        setStatus("ready");
      } catch (error) {
        console.error("Failed to fetch songs:", error);
        setStatus("error");
        toast({
            variant: "destructive",
            title: "Failed to load music",
            description: "Could not fetch the song library.",
        });
      }
    };
    fetchSongs();
  }, [toast, user]);

  useEffect(() => {
    if (currentSong && audioRef.current) {
      audioRef.current.src = currentSong.url;
      audioRef.current.load();
      if (status === 'playing') {
        audioRef.current.play().catch(e => console.error("Audio play failed", e));
      }
      setIsFavorite(currentSong.isFavorite ?? false);
    }
  }, [currentSong, status]);
  
  const playNextSong = () => {
    if (songs.length > 0) {
      const randomIndex = Math.floor(Math.random() * songs.length);
      setCurrentSong(songs[randomIndex]);
      // Keep playing
      setTimeout(() => setStatus('playing'), 100);
    }
  };

  useEffect(() => {
    const audioElement = audioRef.current;
    const updateProgress = () => {
      if (audioElement) {
        const value = (audioElement.currentTime / audioElement.duration) * 100;
        setProgress(isNaN(value) ? 0 : value);
      }
    };

    const handleSongEnd = () => {
        playNextSong();
    };

    audioElement?.addEventListener("timeupdate", updateProgress);
    audioElement?.addEventListener("ended", handleSongEnd);

    return () => {
      audioElement?.removeEventListener("timeupdate", updateProgress);
      audioElement?.removeEventListener("ended", handleSongEnd);
    };
  }, [songs]);

  const togglePlayPause = () => {
    if (!audioRef.current) return;
    if (status === "playing") {
      audioRef.current.pause();
      setStatus("paused");
    } else {
      audioRef.current.play().catch(e => {
        console.error("Audio play failed", e);
        toast({
            variant: "destructive",
            title: "Playback Error",
            description: "Could not play the audio file."
        });
      });
      setStatus("playing");
    }
  };

  const handleFavoriteToggle = async () => {
    if (!user || !currentSong) {
        toast({
            variant: 'destructive',
            title: 'Please log in',
            description: 'You need to be logged in to favorite songs.',
        });
        return;
    }
    try {
        await toggleFavoriteSong(user.uid, currentSong.id);
        const newIsFavorite = !isFavorite;
        setIsFavorite(newIsFavorite);
        toast({
            title: newIsFavorite ? 'Added to favorites' : 'Removed from favorites',
            description: `"${currentSong.title}" by ${currentSong.artist}`,
        })
    } catch(error) {
        const errorMessage = error instanceof Error ? error.message : "Could not update your favorites. Please try again.";
        toast({
            variant: 'destructive',
            title: 'Something went wrong',
            description: errorMessage,
        });
    }
  };

  const formatTime = (seconds: number) => {
    const floored = Math.floor(seconds);
    const min = Math.floor(floored / 60);
    const sec = floored % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const duration = audioRef.current?.duration ?? 0;
  const currentTime = audioRef.current?.currentTime ?? 0;

  const renderPlayerState = () => {
    if (status === 'loading') {
      return <div className="flex flex-col items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Loading station...</p></div>;
    }
    if (status === 'error') {
        return <div className="flex flex-col items-center justify-center h-full text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2">Station is offline</p></div>;
    }
    return (
        <>
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-primary font-semibold">
                    <Radio className="w-4 h-4" />
                    <span>LIVE BROADCAST</span>
                </div>
                <Button variant="ghost" size="icon" onClick={handleFavoriteToggle} disabled={!user}>
                    <Heart className={cn("w-5 h-5", isFavorite && "fill-red-500 text-red-500")} />
                </Button>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">{currentSong?.title || "Unknown Title"}</h2>
              <p className="text-lg text-muted-foreground">by {currentSong?.artist || "Unknown Artist"}</p>
            </div>
            
            <div className="flex flex-col gap-3">
              <Slider value={[progress]} max={100} step={1} onValueChange={(value) => {
                  if(audioRef.current) {
                      audioRef.current.currentTime = (value[0] / 100) * duration;
                  }
              }}/>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
                <Button variant="ghost" size="icon" onClick={playNextSong}>
                  <SkipBack className="w-6 h-6" />
                </Button>
                <Button 
                  size="lg" 
                  className="rounded-full w-16 h-16 bg-primary hover:bg-primary/90" 
                  onClick={togglePlayPause}
                  disabled={status === 'loading' || status === 'error'}
                >
                  {status === 'playing' ? <Pause className="w-8 h-8 fill-primary-foreground" /> : <Play className="w-8 h-8 fill-primary-foreground ml-1" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={playNextSong}>
                  <SkipForward className="w-6 h-6" />
                </Button>
            </div>
        </>
    )
  }

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6">
        <audio ref={audioRef} />
        <div className="flex flex-col md:flex-row gap-6">
          <Image
            src="https://picsum.photos/300/300"
            data-ai-hint="abstract album"
            alt="Album Art"
            width={200}
            height={200}
            className="rounded-lg aspect-square object-cover self-center md:self-start"
          />
          <div className="flex flex-col flex-1 justify-between gap-4 min-h-[200px]">
            {renderPlayerState()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
