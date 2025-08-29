
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Loader2, AlertTriangle, Mic, Youtube } from "lucide-react";
import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Athlete, getAthleteOfTheWeek } from "@/services/athlete-service";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger }from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import PwaInstallGuide from "@/components/pwa-install-guide";
import { usePlayer } from "@/hooks/use-player";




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
            <LiveChat stationId="monroe" />
          </div>
          <div className="md:col-span-1 flex flex-col gap-8">
            <PwaInstallGuide />
          </div>
        </div>
        
        <div className="mt-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Youtube className="w-6 h-6 text-red-600" />
                        City Wars Trailer
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="aspect-video overflow-hidden rounded-lg border">
                        <iframe
                            src="https://www.youtube.com/embed/qmTwliSqmkc"
                            title="YouTube video player"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="w-full h-full"
                        ></iframe>
                    </div>
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
