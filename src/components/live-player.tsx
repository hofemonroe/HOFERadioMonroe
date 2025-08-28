
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipForward, Radio, Heart, Loader2, AlertCircle, User, Music } from "lucide-react";
import { getSongs, SongMetadata, toggleFavoriteSong, isSongFavorite } from "@/services/music-service";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

export default function LivePlayer() {
  const [songs, setSongs] = useState<SongMetadata[]>([]);
  const [currentSong, setCurrentSong] = useState<SongMetadata | null>(null);
  const [upNextSongs, setUpNextSongs] = useState<SongMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isFavoriteLoading, setIsFavoriteLoading] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const getNextUniqueSong = useCallback((existingSongs: (SongMetadata | null)[]) => {
      if (songs.length <= existingSongs.length) return null; // Not enough unique songs
      
      const existingIds = new Set(existingSongs.map(s => s?.id).filter(Boolean));
      const availableSongs = songs.filter(s => !existingIds.has(s.id));
      
      if(availableSongs.length === 0) return null;

      return availableSongs[Math.floor(Math.random() * availableSongs.length)];
  }, [songs]);


  const playNextSong = useCallback(() => {
    if (upNextSongs.length > 0) {
        const nextSong = upNextSongs[0];
        const remainingUpNext = upNextSongs.slice(1);
        const newUpNextSong = getNextUniqueSong([nextSong, ...remainingUpNext]);

        setCurrentSong(nextSong);
        
        const newQueue = [...remainingUpNext];
        if (newUpNextSong) {
            newQueue.push(newUpNextSong);
        }
        setUpNextSongs(newQueue);
    } else if (songs.length > 0) {
        // Fallback for when upNext is empty but we have songs
        const nextSong = getNextUniqueSong([currentSong]);
        setCurrentSong(nextSong);
    }
  }, [upNextSongs, songs.length, currentSong, getNextUniqueSong]);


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
  
  useEffect(() => {
    if (isPlaying && audioRef.current) {
        audioRef.current.play().catch(console.error);
    } else if (!isPlaying && audioRef.current) {
        audioRef.current.pause();
    }
  }, [isPlaying, currentSong]);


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


  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const value = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setProgress(isNaN(value) ? 0 : value);
    }
  };

  const handleSongEnd = () => {
    playNextSong();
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

  const renderPlayerContent = () => {
    if (!currentSong) {
      if (isLoading) {
        return <div className="flex flex-col items-center justify-center h-full min-h-[200px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Loading station...</p></div>;
      }
      if (error) {
        return <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2 text-center max-w-sm">{error}</p></div>;
      }
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Selecting track...</p></div>;
    }
    
    const duration = audioRef.current?.duration ?? 0;
    const currentTime = audioRef.current?.currentTime ?? 0;

    return (
      <div className="flex flex-col">
        <div className="flex flex-col md:flex-row gap-6">
            <Image
              src={currentSong.artistImageUrl || `https://picsum.photos/seed/${currentSong.id}/300/300`}
              data-ai-hint="abstract album"
              alt={currentSong.artist}
              width={200}
              height={200}
              className="rounded-lg aspect-square object-cover object-top self-center md:self-start"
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
                <div className="flex items-center gap-2 mt-1">
                   <Avatar className="h-6 w-6">
                      {currentSong.artistImageUrl && <AvatarImage src={currentSong.artistImageUrl} alt={currentSong.artist} className="object-cover object-top" />}
                      <AvatarFallback><User className="w-4 h-4"/></AvatarFallback>
                  </Avatar>
                  <p className="text-lg text-muted-foreground">by {currentSong.artist}</p>
                </div>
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
                  <div className="w-12 h-12"></div>
                  <Button 
                    size="lg" 
                    className="rounded-full w-16 h-16 bg-primary hover:bg-primary/90" 
                    onClick={() => setIsPlaying(!isPlaying)}
                    disabled={isLoading || !!error}
                  >
                    {isPlaying ? <Pause className="w-8 h-8 fill-primary-foreground" /> : <Play className="w-8 h-8 fill-primary-foreground ml-1" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => playNextSong()} disabled={songs.length <= 1}>
                    <SkipForward className="w-6 h-6" />
                  </Button>
              </div>
          </div>
        </div>
        
        {upNextSongs.length > 0 && (
          <div className="mt-6 pt-4 border-t">
              <h3 className="font-semibold text-muted-foreground mb-2 text-sm">Up Next...</h3>
              <div className="space-y-2">
                {upNextSongs.map((song) => (
                  <div key={song.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 transition-colors">
                    <Image
                      src={song.artistImageUrl || `https://picsum.photos/seed/${song.id}/50/50`}
                      alt={song.artist}
                      width={40}
                      height={40}
                      className="rounded-md aspect-square object-cover object-top"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm text-foreground truncate">{song.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                    </div>
                  </div>
                ))}
              </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6">
        {currentSong?.url && (
            <audio 
              ref={audioRef}
              key={currentSong.id}
              src={currentSong.url} 
              crossOrigin="anonymous" 
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleSongEnd}
              onCanPlay={() => {
                  if (isPlaying) {
                      audioRef.current?.play().catch(console.error);
                  }
              }}
            />
        )}
        {renderPlayerContent()}
      </CardContent>
    </Card>
  );
}
