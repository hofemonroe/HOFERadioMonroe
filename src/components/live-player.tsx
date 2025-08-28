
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

type PlayerStatus = "loading" | "ready" | "playing" | "paused" | "error";

export default function LivePlayer() {
  const [songs, setSongs] = useState<SongMetadata[]>([]);
  const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [progress, setProgress] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isFavoriteLoading, setIsFavoriteLoading] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchSongs = async () => {
    try {
      const fetchedSongs = await getSongs();
      if (fetchedSongs.length === 0) {
        setStatus("error");
        toast({
          variant: "destructive",
          title: "No songs in library",
          description: "Please upload songs on the upload page.",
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

  useEffect(() => {
    fetchSongs();
  }, []);
  
  // Check favorite status when song or user changes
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


  useEffect(() => {
    if (currentSong && audioRef.current) {
      audioRef.current.src = currentSong.url;
      audioRef.current.load();
      if (status === 'playing') {
        audioRef.current.play().catch(e => console.error("Audio play failed", e));
      }
    }
  }, [currentSong, status]);
  
  const playNextSong = () => {
    if (songs.length > 0) {
      let nextSong;
      do {
        const randomIndex = Math.floor(Math.random() * songs.length);
        nextSong = songs[randomIndex];
      } while (songs.length > 1 && nextSong.id === currentSong?.id)
      
      setCurrentSong(nextSong);
      
      // Keep playing if it was playing before
      if (status === 'playing') {
        // We set it to ready, and the useEffect for [currentSong, status] will handle playing
        setStatus('ready');
        setTimeout(() => setStatus('playing'), 50); // A small delay to allow the new source to load
      }
    }
  };

  useEffect(() => {
    const audioElement = audioRef.current;
    
    if (!audioElement) return;

    const updateProgress = () => {
      const value = (audioElement.currentTime / audioElement.duration) * 100;
      setProgress(isNaN(value) ? 0 : value);
    };

    const handleSongEnd = () => {
        playNextSong();
    };

    audioElement.addEventListener("timeupdate", updateProgress);
    audioElement.addEventListener("ended", handleSongEnd);

    return () => {
      audioElement.removeEventListener("timeupdate", updateProgress);
      audioElement.removeEventListener("ended", handleSongEnd);
    };
  }, [songs, currentSong?.id]); // Re-attach listeners if song changes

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
                <Button variant="ghost" size="icon" onClick={handleFavoriteClick} disabled={isFavoriteLoading || !user}>
                    {isFavoriteLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Heart className={cn("w-5 h-5", isFavorited ? "fill-red-500 text-red-500" : "text-muted-foreground")} />}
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
                <Button variant="ghost" size="icon" onClick={playNextSong} disabled={songs.length <= 1}>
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
                <Button variant="ghost" size="icon" onClick={playNextSong} disabled={songs.length <= 1}>
                  <SkipForward className="w-6 h-6" />
                </Button>
            </div>
        </>
    )
  }

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6">
        {currentSong && <audio ref={audioRef} crossOrigin="anonymous" />}
        <div className="flex flex-col md:flex-row gap-6">
          <Image
            src={`https://picsum.photos/seed/${currentSong?.id || '1'}/300/300`}
            data-ai-hint="abstract album"
            alt="Album Art"
            width={200}
            height={200}
            className="rounded-lg aspect-square object-cover self-center md:self-start"
            key={currentSong?.id}
          />
          <div className="flex flex-col flex-1 justify-between gap-4 min-h-[200px]">
            {renderPlayerState()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
