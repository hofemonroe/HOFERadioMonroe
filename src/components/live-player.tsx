
"use client";

import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Radio, Loader2, AlertCircle, User, Music, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { usePlayer } from "@/hooks/use-player";
import { Button } from "./ui/button";


export default function LivePlayer() {
  const { 
    nowPlaying,
    isLoading,
    error,
    isPlaying,
    isMuted,
    toggleMute,
  } = usePlayer();

  const renderPlayerContent = () => {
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
      <>
        <div className="flex flex-col items-center text-center gap-4">
            <div className="relative">
              <Image
                src={nowPlaying.artwork || `https://picsum.photos/seed/${nowPlaying.title}/300/300`}
                data-ai-hint="abstract album"
                alt={nowPlaying.artist || 'album art'}
                width={250}
                height={250}
                className="rounded-lg aspect-square object-cover object-top shadow-2xl"
                priority
              />
            </div>

            <div className="flex flex-col gap-2 mt-4 w-full">
                <div className="flex items-center justify-center gap-2 text-sm text-primary font-semibold uppercase">
                    <Radio className={cn("w-4 h-4", isPlaying && !isMuted && "animate-pulse")} />
                    <span>Live Radio</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground">{nowPlaying.title || 'HOFE Radio'}</h2>
                <div className="flex items-center gap-2 justify-center">
                   <Avatar className="h-6 w-6">
                      {nowPlaying.artwork && <AvatarImage src={nowPlaying.artwork} alt={nowPlaying.artist || ''} />}
                      <AvatarFallback><Music className="w-4 h-4"/></AvatarFallback>
                  </Avatar>
                  <p className="text-lg text-muted-foreground">{nowPlaying.artist || 'Live Mix'}</p>
                </div>
            </div>
        </div>
        <div className="absolute top-4 right-4">
            <Button variant="ghost" size="icon" onClick={toggleMute}>
                {isMuted ? <VolumeX /> : <Volume2 />}
                <span className="sr-only">Toggle Mute</span>
            </Button>
        </div>
      </>
    )
  }

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10 relative">
      <CardContent className="p-4 md:p-6">
        {renderPlayerContent()}
      </CardContent>
    </Card>
  );
}
