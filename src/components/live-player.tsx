
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SkipForward, ListMusic, Play, Loader2, Heart, Pause, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePlayer } from "@/hooks/use-player";
import Image from "next/image";
import { SongMetadata } from "@/services/music-service";


export function NextUpList({ songs, onSkip }: { songs: SongMetadata[], onSkip: () => void }) {
  if (!songs || songs.length === 0) {
    return null;
  }
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <ListMusic className="w-5 h-5" />
            Next Up
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {songs.map((song, index) => (
            <li
              key={song.id}
              className={cn(
                "flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors"
              )}
            >
              <div className="flex items-center gap-3">
                 <Avatar className="h-10 w-10 rounded-md">
                    <AvatarImage src={song.artistImageUrl || `https://picsum.photos/seed/${song.title}/50/50`} alt={song.title} />
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {song.title[0]}
                    </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium text-foreground">{song.title}</p>
                  <p className="text-xs text-muted-foreground">{song.artist}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {index === 0 && (
                   <Button
                    size="icon"
                    variant="ghost"
                    onClick={onSkip}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <SkipForward className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}


export default function LivePlayer() {
    const { 
        nowPlaying, 
        isPlaying, 
        togglePlay,
        isLoading, 
        isLiked, 
        toggleLike,
        upNext,
        skipSong,
        isSkipping
    } = usePlayer();

    if (isLoading) {
        return (
            <Card className="flex items-center justify-center p-8">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="ml-4">Connecting to stream...</p>
            </Card>
        );
    }
    
    return (
        <div className="flex flex-col gap-4">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Radio className="w-6 h-6 text-primary animate-pulse"/>
                            Live Stream
                        </div>
                        <span className="text-xs font-normal bg-primary/20 text-primary-foreground px-2 py-1 rounded">
                            {nowPlaying ? "ON AIR" : "OFFLINE"}
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-6 text-center">
                    <div className="relative">
                        <Image 
                             src={nowPlaying?.artistImageUrl || 'https://picsum.photos/300/300'}
                             alt={nowPlaying?.title || 'HOFE Radio'}
                             width={300}
                             height={300}
                             className="rounded-lg object-cover aspect-square shadow-lg"
                        />
                    </div>
                     <div>
                        <h2 className="text-2xl font-bold">{nowPlaying?.title || 'Radio Silence'}</h2>
                        <p className="text-muted-foreground">{nowPlaying?.artist || 'Check back soon'}</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={toggleLike} 
                            disabled={!nowPlaying}
                            className="w-12 h-12"
                        >
                            <Heart className={cn("w-6 h-6", isLiked && "fill-primary text-primary")} />
                        </Button>
                        <Button onClick={togglePlay} disabled={!nowPlaying} className="w-16 h-16 rounded-full">
                            {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8" />}
                        </Button>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={skipSong} 
                            disabled={!nowPlaying || isSkipping}
                            className="w-12 h-12"
                        >
                            {isSkipping ? <Loader2 className="w-6 h-6 animate-spin" /> : <SkipForward className="w-6 h-6" />}
                        </Button>
                    </div>
                </CardContent>
            </Card>
            <NextUpList songs={upNext} onSkip={skipSong}/>
        </div>
    );
}

