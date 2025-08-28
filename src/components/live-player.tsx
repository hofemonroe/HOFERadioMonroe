
"use client";

import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Radio, Heart, Loader2, AlertCircle, User, PlayCircle, Volume2, VolumeX, Mic2, Music } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { usePlayer } from "@/hooks/use-player";
import { SongMetadata } from "@/services/music-service";
import { getUpNextSong } from "@/services/playlist-service";
import { useEffect, useState } from "react";
import { Separator } from "./ui/separator";

const UpNextDisplay = ({ stationId, currentSongId }: { stationId: string, currentSongId: string | undefined }) => {
    const [nextSong, setNextSong] = useState<SongMetadata | null>(null);

    useEffect(() => {
        const fetchNextSong = async () => {
            if (stationId && currentSongId) {
                const upNext = await getUpNextSong(stationId, currentSongId);
                setNextSong(upNext);
            }
        };

        fetchNextSong();
    }, [stationId, currentSongId]);

    if (!nextSong) {
        return null;
    }

    return (
        <>
            <Separator className="my-4" />
            <div className="flex items-center gap-3 px-2">
                <Music className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Up Next</p>
                    <p className="text-sm font-medium text-foreground truncate">{nextSong.title}</p>
                    <p className="text-sm text-muted-foreground truncate">{nextSong.artist}</p>
                </div>
                 {nextSong.artistImageUrl && (
                    <Image
                        src={nextSong.artistImageUrl}
                        alt={nextSong.artist}
                        width={40}
                        height={40}
                        className="rounded-md aspect-square object-cover"
                    />
                )}
            </div>
        </>
    );
};


export default function LivePlayer() {
  const { 
    currentSong, 
    progress,
    isLoading,
    error,
    isFavorited,
    isFavoriteLoading,
    isMuted,
    audioRef,
    toggleMute,
    handleFavoriteClick,
    formatTime,
    stationId,
    isPlaying,
  } = usePlayer();

  const { toast } = useToast();
  const { user } = useAuth();
  
  const onFavoriteClick = async () => {
    if (!user || !currentSong) {
        toast({ variant: 'destructive', title: 'Please log in', description: 'You must be logged in to favorite songs.'});
        return;
    }
    await handleFavoriteClick();
  }


  const renderPlayerContent = () => {
    if (isLoading) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Connecting to {stationId} station...</p></div>;
    }
    if (error) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2 text-center max-w-sm">{error}</p></div>;
    }
    if (!currentSong) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Station is offline. Starting up...</p></div>;
    }
    
    const duration = audioRef.current?.duration ?? currentSong.duration ?? 0;
    const currentTime = audioRef.current?.currentTime ?? 0;

    return (
      <div className="flex flex-col">
        <div className="relative flex flex-col md:flex-row gap-6">
            <div className="relative self-center md:self-start">
              <Image
                src={currentSong.artistImageUrl || `https://picsum.photos/seed/${currentSong.id}/300/300`}
                data-ai-hint="abstract album"
                alt={currentSong.artist}
                width={200}
                height={200}
                className="rounded-lg aspect-square object-cover object-top"
              />
              {isMuted && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center rounded-lg">
                  <VolumeX className="w-12 h-12 text-white/70" />
                  <span className="mt-2 text-white/70 font-semibold">Muted</span>
                </div>
              )}
            </div>

            <div className="flex flex-col flex-1 justify-between gap-4 min-h-[200px]">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-primary font-semibold uppercase">
                      <Radio className={cn("w-4 h-4", isPlaying && !isMuted && "animate-pulse")} />
                      <span>Live on {stationId}</span>
                  </div>
                  <div className="flex items-center">
                    <p className="text-sm text-muted-foreground hidden md:block mr-4">Like to add to your favorites playlist</p>
                    <Button variant="ghost" size="icon" onClick={onFavoriteClick} disabled={isFavoriteLoading || !user}>
                        {isFavoriteLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Heart className={cn("w-5 h-5", isFavorited ? "fill-red-500 text-red-500" : "text-muted-foreground")} />}
                    </Button>
                  </div>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">{currentSong.title}</h2>
                <div className="flex items-center gap-2 mt-1">
                   <Avatar className="h-6 w-6">
                      {currentSong.artistImageUrl && <AvatarImage src={currentSong.artistImageUrl} alt={currentSong.artist} className="object-cover object-top" />}
                      <AvatarFallback><User className="w-4 h-4"/></AvatarFallback>
                  </Avatar>
                  <p className="text-lg text-muted-foreground">by {currentSong.artist}</p>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                    <div className="flex items-center gap-1.5">
                        <Heart className="w-4 h-4"/>
                        <span>{currentSong.likeCount ?? 0}</span>
                    </div>
                     <div className="flex items-center gap-1.5">
                        <PlayCircle className="w-4 h-4"/>
                        <span>{currentSong.streamCount ?? 0}</span>
                    </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-3">
                <Slider value={[progress]} max={100} step={1} disabled />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-6">
                  <Button variant="ghost" size="icon" onClick={toggleMute} disabled={isLoading || !!error}>
                    {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                  </Button>
                   {/* Empty space for alignment */}
                  <div className="w-16 h-16" />
                  <div className="w-10 h-10" />
              </div>
          </div>
        </div>
        {stationId && <UpNextDisplay stationId={stationId} currentSongId={currentSong.id} />}
      </div>
    )
  }

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6">
        {renderPlayerContent()}
      </CardContent>
    </Card>
  );
}
