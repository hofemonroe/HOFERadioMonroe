
"use client";

import Image from "next/image";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Radio, Loader2, AlertCircle, User, Heart, Play, Music } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { usePlayer } from "@/hooks/use-player";
import { Separator } from "./ui/separator";
import { Button } from "./ui/button";


export default function LivePlayer() {
  const { 
    currentSong,
    isLoading,
    error,
    isPlaying,
    stationId,
    upNextQueue,
    isCurrentSongLiked,
    toggleLike,
    isLikeActionPending
  } = usePlayer();

  const renderPlayerContent = () => {
    if (isLoading) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[300px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Connecting to {stationId} station...</p></div>;
    }
    if (error) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2 text-center max-w-sm">{error}</p></div>;
    }
    if (!currentSong) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[300px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Station is offline. Starting up...</p></div>;
    }

    return (
      <>
        <div className="flex flex-col items-center text-center gap-4">
            <div className="relative">
              <Image
                src={currentSong.artistImageUrl || `https://picsum.photos/seed/${currentSong.id}/300/300`}
                data-ai-hint="abstract album"
                alt={currentSong.artist}
                width={250}
                height={250}
                className="rounded-lg aspect-square object-cover object-top shadow-2xl"
                priority
              />
            </div>

            <div className="flex flex-col gap-2 mt-4 w-full">
                <div className="flex items-center justify-center gap-2 text-sm text-primary font-semibold uppercase">
                    <Radio className={cn("w-4 h-4", isPlaying && "animate-pulse")} />
                    <span>Live Radio</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground">{currentSong.title}</h2>
                <div className="flex items-center gap-2 justify-center">
                   <Avatar className="h-6 w-6">
                      {currentSong.artistImageUrl && <AvatarImage src={currentSong.artistImageUrl} alt={currentSong.artist} />}
                      <AvatarFallback><User className="w-4 h-4"/></AvatarFallback>
                  </Avatar>
                  <p className="text-lg text-muted-foreground">{currentSong.artist}</p>
                </div>
                 <div className="flex items-center justify-center gap-4 text-muted-foreground mt-2">
                    <div className="flex items-center gap-1.5">
                      <Play className="w-4 h-4"/>
                      <span className="text-sm font-medium">{currentSong.streamCount || 0}</span>
                    </div>
                     <Button variant="ghost" size="sm" className="flex items-center gap-1.5" onClick={toggleLike} disabled={isLikeActionPending}>
                      <Heart className={cn("w-4 h-4", isCurrentSongLiked && "text-red-500 fill-current")} />
                      <span className="text-sm font-medium">{currentSong.likeCount || 0}</span>
                    </Button>
                </div>
            </div>
        </div>
        {upNextQueue.length > 0 && (
          <div className="mt-8">
            <Separator />
            <div className="py-4">
              <h3 className="text-center font-semibold text-muted-foreground mb-4">Up Next</h3>
              <ul className="space-y-3">
                {upNextQueue.map((song) => (
                  <li key={song.id} className="flex items-center gap-4">
                     <Avatar className="h-10 w-10">
                        <AvatarImage src={song.artistImageUrl || `https://picsum.photos/seed/${song.id}/50/50`}/>
                        <AvatarFallback><Music className="w-5 h-5"/></AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{song.title}</p>
                      <p className="text-sm text-muted-foreground truncate">{song.artist}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </>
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
