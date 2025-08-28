
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Loader2, AlertTriangle } from "lucide-react";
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


const AthleteOfTheWeek = () => {
    const [athlete, setAthlete] = useState<Athlete | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchAthlete = async () => {
            try {
                const currentAthlete = await getAthleteOfTheWeek();
                setAthlete(currentAthlete);
            } catch (err) {
                console.error(err);
                setError("Could not load Athlete of the Week data.");
            } finally {
                setLoading(false);
            }
        }
        fetchAthlete();
    }, []);

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Award className="w-6 h-6 text-primary"/>Highlight</CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center h-48">
                    <Loader2 className="w-8 h-8 animate-spin" />
                </CardContent>
            </Card>
        );
    }
    
    if (error || !athlete) {
         return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Award className="w-6 h-6 text-primary"/>Highlight</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col justify-center items-center h-48 text-destructive">
                    <AlertTriangle className="w-8 h-8" />
                    <p className="mt-2 text-center">{error || "Athlete of the Week not set."}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 mt-6">
                <div className="transform rotate-45 bg-primary/90 text-center text-primary-foreground font-semibold py-1 px-16 text-xs uppercase tracking-wider">
                    Athlete of the Week
                </div>
            </div>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Award className="w-6 h-6 text-primary"/>
                    Highlight
                </CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4 items-center">
                <Image
                    src={athlete.imageUrl || "https://picsum.photos/seed/athlete/300/300"}
                    alt={athlete.name}
                    data-ai-hint="football player portrait"
                    width={300}
                    height={300}
                    className="rounded-lg border-2 border-primary/50 aspect-square object-cover object-top shadow-lg w-full"
                />
                <div className="flex flex-col text-left">
                    <h3 className="text-2xl font-bold">{athlete.name}</h3>
                    <p className="text-lg text-primary font-semibold">{athlete.school}</p>
                    <div className="mt-4 w-full bg-gradient-to-r from-background via-muted/50 to-background p-3 rounded-lg border">
                        <p className="text-md text-foreground font-medium">
                            {athlete.stats}
                        </p>
                    </div>
                     {athlete.article && (
                        <div className="mt-4">
                            <p className="text-sm text-muted-foreground line-clamp-3">{athlete.article}</p>
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="link" className="px-0 h-auto text-sm">Read More</Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>{athlete.name} - Athlete of the Week</DialogTitle>
                                    </DialogHeader>
                                    <ScrollArea className="max-h-[60vh] pr-4">
                                        <div className="flex flex-col gap-4">
                                             <Image
                                                src={athlete.imageUrl || "https://picsum.photos/seed/athlete/400/400"}
                                                alt={athlete.name}
                                                width={400}
                                                height={400}
                                                className="rounded-lg object-cover w-full aspect-video"
                                            />
                                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{athlete.article}</p>
                                        </div>
                                    </ScrollArea>
                                </DialogContent>
                            </Dialog>
                        </div>
                    )}
                </div>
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
            <AthleteOfTheWeek />
            <PwaInstallGuide />
          </div>
        </div>
      </main>
    </div>
  );
}
