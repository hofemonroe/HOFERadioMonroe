"use client";

import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Radio, Heart, Loader2, AlertCircle, User, PlayCircle, Volume2, VolumeX, SkipForward, Music, Play, BarChart2, Pause, Rewind } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { usePlayer } from "@/hooks/use-player";


export default function LivePlayer() {
  const { 
    currentSong, 
    onDemandSong,
    upNextSongs,
    progress,
    isLoading,
    error,
    isFavorited,
    isFavoriteLoading,
    isMuted,
    audioRef,
    toggleMute,
    handleFavoriteClick,
    handleSkip,
    formatTime,
    stationId,
    isPlaying,
    togglePlayPause,
    handleSeek,
    returnToLive,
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
    if (isLoading && !onDemandSong) {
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
    const isLive = !onDemandSong;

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
            </div>

            <div className="flex flex-col flex-1 justify-between gap-4 min-h-[200px]">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-primary font-semibold uppercase">
                        <Radio className={cn("w-4 h-4", isPlaying && isLive && "animate-pulse")} />
                        <span>{isLive ? "Local Music" : "On Demand"}</span>
                    </div>
                     {!isLive && (
                        <Button onClick={returnToLive} size="sm" variant="outline">
                           <Rewind className="mr-2 h-4 w-4"/>
                           Return to Live
                        </Button>
                    )}
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground">{currentSong.title}</h2>
                <div className="flex items-center gap-2">
                   <Avatar className="h-6 w-6">
                      {currentSong.artistImageUrl && <AvatarImage src={currentSong.artistImageUrl} alt={currentSong.artist} className="object-cover object-top" />}
                      <AvatarFallback><User className="w-4 h-4"/></AvatarFallback>
                  </Avatar>
                  <p className="text-lg text-muted-foreground">by {currentSong.artist}</p>
                </div>

                <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                            <Heart className="w-4 h-4 text-red-500/80"/>
                            <span>{currentSong.likeCount || 0} Likes</span>
                        </div>
                         <div className="flex items-center gap-1.5">
                            <BarChart2 className="w-4 h-4 text-primary/80"/>
                            <span>{currentSong.streamCount || 0} Streams</span>
                        </div>
                    </div>
                     <div className="flex flex-col items-end gap-1">
                        <p className="text-xs text-muted-foreground">Like to add to your favorite playlist</p>
                        <Button variant="ghost" size="icon" onClick={onFavoriteClick} disabled={isFavoriteLoading || !user} className="self-end">
                            {isFavoriteLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Heart className={cn("w-5 h-5", isFavorited ? "fill-red-500 text-red-500" : "text-muted-foreground")} />}
                        </Button>
                    </div>
                 </div>
              </div>
              
              <div className="flex flex-col gap-3">
                <Slider 
                    value={[progress]} 
                    max={100} 
                    step={1}
                    onValueChange={(value) => handleSeek(value[0])}
                    disabled={isLoading || !!error || !duration}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

               <div className="flex items-center justify-between gap-4">
                  <Button variant="ghost" size="icon" onClick={toggleMute} disabled={isLoading || !!error}>
                    {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                  </Button>
                  <Button size="icon" className="w-16 h-16 rounded-full shadow-lg" onClick={togglePlayPause}>
                      {isPlaying ? <Pause className="w-8 h-8"/> : <Play className="w-8 h-8 ml-1"/>}
                  </Button>
                   <Button variant="ghost" size="icon" onClick={handleSkip} disabled={isLoading || !!error || !isLive}>
                      <SkipForward className="w-6 h-6"/>
                  </Button>
              </div>
          </div>
        </div>
         {isLive && upNextSongs.length > 0 && (
            <div className="mt-6 border-t pt-4">
                <h3 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase text-left mb-4">Up Next...</h3>
                <div className="space-y-3 text-left">
                    {upNextSongs.map((song, index) => (
                        <div key={song.id} className="flex items-center justify-start gap-4">
                             <Avatar className="h-10 w-10">
                                {song.artistImageUrl && <AvatarImage src={song.artistImageUrl} alt={song.artist} />}
                                <AvatarFallback><Music className="w-5 h-5"/></AvatarFallback>
                            </Avatar>
                             <p className="text-sm text-left">
                                <span className="font-medium text-foreground">{song.title}</span>
                                <span className="text-muted-foreground"> by {song.artist}</span>
                            </p>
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
        {renderPlayerContent()}
      </CardContent>
    </Card>
  );
}
