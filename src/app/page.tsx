
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Loader2, AlertTriangle, Star } from "lucide-react";
import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Athlete, getAthleteOfTheWeek } from "@/services/athlete-service";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import PwaInstallGuide from "@/components/pwa-install-guide";
import { usePlayer } from "@/hooks/use-player";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";


const athleteHighlights = [
    {
        name: 'Jamarion "Jay" Gasper',
        school: "Neville High School",
        stats: "QB | 1,250 YDS, 15 TDs",
        article: "Gasper's dual-threat capability makes him a nightmare for defenses. With a strong arm and the ability to escape the pocket, he has led Neville's offense with remarkable precision this season, making clutch plays in critical moments.",
        imageUrl: "https://picsum.photos/seed/jay-gasper/400/400",
        aiHint: "football quarterback"
    },
    {
        name: 'David "The Bull" Robinson',
        school: "Ouachita Parish High School",
        stats: "RB | 980 YDS, 12 TDs",
        article: "Known for his powerful running style and exceptional vision, 'The Bull' has been an unstoppable force in the backfield. Robinson consistently breaks tackles and finds openings, making him a key player in Ouachita's ground game.",
        imageUrl: "https://picsum.photos/seed/david-robinson/400/400",
        aiHint: "football running back"
    },
    {
        name: 'Chris "Showtime" Harris',
        school: "Carroll High School",
        stats: "WR | 45 REC, 750 YDS, 9 TDs",
        article: "Harris lives up to his nickname 'Showtime' with spectacular catches and breakaway speed. As the go-to receiver, his reliable hands and route-running skills have made him a top target and a constant deep threat for Carroll's passing attack.",
        imageUrl: "https://picsum.photos/seed/chris-harris/400/400",
        aiHint: "football receiver"
    },
];

const AthleteHighlights = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Star className="w-6 h-6 text-primary"/>Athletes to Watch</CardTitle>
                <CardDescription>Highlights from the Monroe area's top talent.</CardDescription>
            </CardHeader>
            <CardContent>
                <Carousel
                    opts={{
                        align: "start",
                        loop: true,
                    }}
                    className="w-full max-w-xs mx-auto"
                >
                    <CarouselContent>
                        {athleteHighlights.map((athlete, index) => (
                            <CarouselItem key={index}>
                                <div className="p-1">
                                    <div className="flex flex-col items-center text-center gap-4">
                                        <Image
                                            src={athlete.imageUrl}
                                            alt={athlete.name}
                                            data-ai-hint={athlete.aiHint}
                                            width={300}
                                            height={300}
                                            className="rounded-lg border-2 border-primary/50 aspect-square object-cover object-top shadow-lg w-full"
                                        />
                                        <div className="flex flex-col">
                                            <h3 className="text-xl font-bold">{athlete.name}</h3>
                                            <p className="text-md text-primary font-semibold">{athlete.school}</p>
                                            <div className="mt-2 w-full bg-gradient-to-r from-background via-muted/50 to-background p-2 rounded-lg border">
                                                <p className="text-sm text-foreground font-medium">
                                                    {athlete.stats}
                                                </p>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{athlete.article}</p>
                                        </div>
                                    </div>
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    <CarouselPrevious />
                    <CarouselNext />
                </Carousel>
            </CardContent>
        </Card>
    );
};


export default function Home() {
  const { setStationId } = usePlayer();

  useEffect(() => {
    setStationId('monroe');
  }, [setStationId]);

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
      <Header />
      <main className="flex-1 p-4 md:p-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="md:col-span-2 flex flex-col gap-8">
            <LivePlayer />
          </div>
          <div className="md:col-span-1 flex flex-col gap-8">
            <LiveChat stationId="monroe" />
            <AthleteHighlights />
            <PwaInstallGuide />
          </div>
        </div>
      </main>
    </div>
  );
}
