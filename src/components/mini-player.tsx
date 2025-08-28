
"use client";

import { usePlayer } from "@/hooks/use-player";
import Image from "next/image";
import { Button } from "./ui/button";
import { Pause, Play, SkipForward } from "lucide-react";
import { Slider } from "./ui/slider";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function MiniPlayer() {
    const { 
        currentSong, 
        isPlaying, 
        progress,
        upNextSongs,
        togglePlay,
        playNextSong,
        handleSeek,
    } = usePlayer();

    if (!currentSong) {
        return null;
    }

    return (
        <div className="fixed bottom-0 left-0 right-0 h-20 bg-background/95 border-t border-border/40 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-50">
            <div className="container flex items-center h-full max-w-screen-2xl">
                <div className="flex items-center gap-4 w-full">
                    {/* Song Info */}
                    <div className="flex items-center gap-3 flex-1 min-w-0 md:w-1/4">
                        <Image
                            src={currentSong.artistImageUrl || `https://picsum.photos/seed/${currentSong.id}/50/50`}
                            alt={currentSong.artist}
                            width={48}
                            height={48}
                            className="rounded-md aspect-square object-cover object-top"
                        />
                        <div className="min-w-0">
                            <Link href="/" className="font-semibold text-foreground truncate hover:underline">{currentSong.title}</Link>
                            <p className="text-xs text-muted-foreground truncate">{currentSong.artist}</p>
                        </div>
                    </div>
                    
                    {/* Player Controls */}
                    <div className="flex items-center justify-center gap-2 flex-2 md:w-1/2">
                         <Button 
                            size="icon"
                            variant="ghost"
                            onClick={togglePlay}
                         >
                            {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                        </Button>
                        <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => playNextSong()}
                            disabled={upNextSongs.length < 1}
                        >
                            <SkipForward className="w-5 h-5" />
                        </Button>
                    </div>

                    {/* Progress Bar (optional, good for desktop) */}
                     <div className="hidden md:flex items-center gap-2 flex-1 w-1/4">
                         <Slider 
                            value={[progress]} 
                            max={100} 
                            step={1} 
                            onValueChange={(value) => handleSeek(value[0])}
                            className="w-full"
                        />
                    </div>
                </div>
            </div>
             {/* Mobile progress bar */}
            <div className={cn("absolute bottom-0 left-0 h-1 bg-primary md:hidden", isPlaying && "animate-pulse")} style={{width: `${progress}%`}}></div>
        </div>
    );
}
