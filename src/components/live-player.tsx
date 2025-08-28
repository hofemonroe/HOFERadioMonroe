
"use client";

import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipForward, Radio, Heart, Loader2, AlertCircle, User, PlayCircle, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { usePlayer } from "@/hooks/use-player";
import { useEffect, useState } from "react";

export default function LivePlayer() {
  const { 
    currentSong, 
    upNextSongs,
    isPlaying, 
    progress,
    isLoading,
    error,
    isFavorited,
    isFavoriteLoading,
    audioRef,
    togglePlay,
    playNextSong,
    handleFavoriteClick,
    handleSeek,
    formatTime
  } = usePlayer();

  const { toast } = useToast();
  const { user } = useAuth();
  
  // The player logic is now almost entirely in usePlayer hook
  // We just need to handle UI events.

  const onFavoriteClick = async () => {
    if (!user || !currentSong) {
        toast({ variant: 'destructive', title: 'Please log in', description: 'You must be logged in to favorite songs.'});
        return;
    }
    await handleFavoriteClick();
  }


  const renderPlayerContent = () => {
    if (isLoading) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Loading station...</p></div>;
    }
    if (error) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2 text-center max-w-sm">{error}</p></div>;
    }
    if (!currentSong) {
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
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground hidden md:block">Like to add to favorites</p>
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
                <Slider value={[progress]} max={100} step={1} onValueChange={(value) => handleSeek(value[0])}/>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2">
                  <Button 
                    size="lg" 
                    className="rounded-full w-16 h-16 bg-primary hover:bg-primary/90" 
                    onClick={togglePlay}
                    disabled={isLoading || !!error}
                  >
                    {isPlaying ? <Pause className="w-8 h-8 fill-primary-foreground" /> : <Play className="w-8 h-8 fill-primary-foreground ml-1" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => playNextSong()} disabled={upNextSongs.length < 1}>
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
        {renderPlayerContent()}
      </CardContent>
    </Card>
  );
}
