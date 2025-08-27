"use client";

import { useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, Radio, Volume2, Mic2 } from "lucide-react";

export default function LivePlayer() {
  const [isPlaying, setIsPlaying] = useState(true);

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 shadow-lg shadow-primary/10">
      <CardContent className="p-4 md:p-6">
        <div className="flex flex-col md:flex-row gap-6">
          <Image
            src="https://picsum.photos/300/300"
            data-ai-hint="abstract album"
            alt="Album Art"
            width={200}
            height={200}
            className="rounded-lg aspect-square object-cover self-center md:self-start"
          />
          <div className="flex flex-col flex-1 justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm text-primary font-semibold">
                <Radio className="w-4 h-4" />
                <span>LIVE BROADCAST</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">Midnight Groove</h2>
              <p className="text-lg text-muted-foreground">by DJ Electron</p>
            </div>
            
            <div className="flex flex-col gap-3">
              <Slider defaultValue={[33]} max={100} step={1} />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1:02</span>
                <span>3:45</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon">
                <Mic2 className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon">
                  <SkipBack className="w-6 h-6" />
                </Button>
                <Button 
                  size="lg" 
                  className="rounded-full w-16 h-16 bg-primary hover:bg-primary/90" 
                  onClick={() => setIsPlaying(!isPlaying)}
                >
                  {isPlaying ? <Pause className="w-8 h-8 fill-primary-foreground" /> : <Play className="w-8 h-8 fill-primary-foreground ml-1" />}
                </Button>
                <Button variant="ghost" size="icon">
                  <SkipForward className="w-6 h-6" />
                </Button>
              </div>
              <Button variant="ghost" size="icon">
                <Volume2 className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
