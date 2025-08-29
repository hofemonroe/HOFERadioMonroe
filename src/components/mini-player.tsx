
"use client";

import { usePlayer } from "@/hooks/use-player";
import Image from "next/image";
import Link from "next/link";
import { Volume2, VolumeX, Radio } from "lucide-react";
import { Button } from "./ui/button";

export default function MiniPlayer() {
    const { 
        nowPlaying, 
        isPlaying,
        isMuted,
        toggleMute
    } = usePlayer();

    if (!nowPlaying) {
        return null;
    }

    return (
        <div className="fixed bottom-0 left-0 right-0 h-20 bg-background/95 border-t border-border/40 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-50">
            <div className="container flex items-center justify-between h-full max-w-screen-2xl">
                {/* Song Info */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Image
                        src={nowPlaying.artistImageUrl || `https://picsum.photos/seed/${nowPlaying.title}/50/50`}
                        alt={nowPlaying.artist || 'album art'}
                        width={48}
                        height={48}
                        className="rounded-md aspect-square object-cover object-top"
                    />
                    <div className="min-w-0">
                        <Link href="/" className="font-semibold text-foreground truncate hover:underline">{nowPlaying.title || 'Live Stream'}</Link>
                        <p className="text-xs text-muted-foreground truncate">{nowPlaying.artist || 'HOFE Radio'}</p>
                    </div>
                </div>
                
                {/* Status Indicator */}
                <div className="flex items-center justify-center gap-2">
                   {isPlaying && !isMuted ? (
                     <div className="flex items-center gap-2 text-primary">
                        <Radio className="w-4 h-4 animate-pulse"/>
                        <span className="text-sm font-medium hidden sm:inline">LIVE</span>
                     </div>
                   ) : (
                     <div className="flex items-center gap-2 text-muted-foreground">
                        <Radio className="w-4 h-4"/>
                        <span className="text-sm font-medium hidden sm:inline">OFFLINE</span>
                     </div>
                   )}
                </div>

                {/* Volume Controls */}
                <div className="flex items-center justify-end gap-2 flex-1">
                     <Button variant="ghost" size="icon" onClick={toggleMute}>
                        {isMuted ? <VolumeX /> : <Volume2 />}
                        <span className="sr-only">Toggle Mute</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}
