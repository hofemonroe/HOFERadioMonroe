
"use client";

import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Radio, Loader2, AlertCircle, Heart, Music, Play, Pause, ListMusic, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { usePlayer } from "@/hooks/use-player";
import { Button } from "./ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Separator } from "./ui/separator";
import { SongMetadata } from "@/services/music-service";


const PlayerContent = () => {
    const { user } = useAuth();
    const { 
        isLoading,
        error,
        isPlaying,
        isLiked,
        toggleLike,
        togglePlay,
        nowPlaying,
        skipSong,
        isSkipping,
    } = usePlayer();

    
    if (isLoading) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[300px]"><Loader2 className="w-8 h-8 animate-spin" /> <p className="mt-2 text-muted-foreground">Connecting to Live Stream...</p></div>;
    }
    if (error) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-destructive"><AlertCircle className="w-8 h-8" /> <p className="mt-2 text-center max-w-sm">{error}</p></div>;
    }
    if (!nowPlaying) {
      return <div className="flex flex-col items-center justify-center h-full min-h-[300px]"><Radio className="w-8 h-8" /> <p className="mt-2 text-muted-foreground">Station is Offline</p></div>;
    }

    return (
      <div className="flex flex-col items-center text-center gap-4">
          <div className="relative">
            <Image
              src={nowPlaying.artistImageUrl || `https://picsum.photos/seed/${nowPlaying.title}/300/300`}
              data-ai-hint="abstract album"
              alt={nowPlaying.artist || 'album art'}
              width={250}
              height={250}
              className="rounded-lg aspect-square object-cover object-top shadow-2xl"
              priority
            />
          </div>

          <div className="flex flex-col gap-1 w-full">
              <div className="flex items-center justify-center gap-2 text-sm text-primary font-semibold uppercase">
                  <Radio className={cn("w-4 h-4", isPlaying && "animate-pulse")} />
                  <span>Live Radio</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">{nowPlaying.title || 'HOFE Radio'}</h2>
              <div className="flex items-center gap-2 justify-center">
                  <Avatar className="h-6 w-6">
                    {nowPlaying.artistImageUrl && <AvatarImage src={nowPlaying.artistImageUrl} alt={nowPlaying.artist || ''} />}
                    <AvatarFallback><Music className="w-4 h-4"/></AvatarFallback>
                  </Avatar>
                  <p className="text-lg text-muted-foreground">{nowPlaying.artist || 'Live Mix'}</p>
              </div>
          </div>
          <div className="flex items-center justify-center gap-4 w-full">
             <Button variant="ghost" className="h-16 w-16 rounded-full flex flex-col items-center justify-center gap-1" onClick={toggleLike} disabled={!user} title={user ? "Favorite song" : "Log in to favorite"}>
              <Heart className={cn("w-6 h-6", isLiked ? "text-red-500 fill-current" : "text-muted-foreground")} />
              <span className={cn("text-sm font-medium", isLiked ? "text-red-500" : "text-muted-foreground")}>{nowPlaying.likeCount || 0}</span>
            </Button>
            
             <Button size="icon" onClick={togglePlay} className="h-16 w-16 rounded-full shadow-lg">
                {isPlaying ? <Pause className="h-8 w-8" /> : <Play className="h-8 w-8 -mr-1" />}
             </Button>

            <Button variant="ghost" size="icon" title="Next Song" className="h-16 w-16" onClick={skipSong} disabled={isSkipping}>
                {isSkipping ? <Loader2 className="w-6 h-6 animate-spin" /> : <SkipForward className="w-6 h-6 text-muted-foreground" />}
            </Button>
          </div>
      </div>
    );
};


const UpNextList = ({ upNext }: { upNext: SongMetadata[] }) => {
    if (upNext.length === 0) return null;

    return (
        <>
            <Separator className="my-4" />
            <div className="px-6 pb-4">
                <h3 className="mb-4 text-lg font-medium flex items-center gap-2"><ListMusic className="w-5 h-5"/> Up Next</h3>
                <div className="space-y-3">
                    {upNext.map(song => (
                        <div key={song.id} className="flex items-center gap-3">
                             <Image 
                                src={song.artistImageUrl || `https://picsum.photos/seed/${song.title}/50/50`} 
                                alt={song.artist}
                                width={40}
                                height={40}
                                className="rounded-md aspect-square object-cover"
                            />
                            <div>
                                <p className="font-semibold text-sm">{song.title}</p>
                                <p className="text-xs text-muted-foreground">{song.artist}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
};


export default function LivePlayer() {
  const { 
    isLoading,
    error,
    nowPlaying,
    upNext,
  } = usePlayer();

  const showUpNext = !isLoading && !error && nowPlaying && upNext.length > 0;

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6 pb-0">
        <PlayerContent />
      </CardContent>
      {showUpNext && <UpNextList upNext={upNext} />}
    </Card>
  );
}
