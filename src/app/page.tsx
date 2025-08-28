
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Loader2, AlertTriangle, Mic } from "lucide-react";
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


const AthleteOfTheWeek = () => {
    const [athlete, setAthlete] = useState<Athlete | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchAthlete = async () => {
            try {
                const currentAthlete = await getAthleteOfTheWeek();
                setAthlete(currentAthlete);
            } catch (err) {
                console.error("Failed to fetch athlete:", err);
                setError("Could not load athlete information.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchAthlete();
    }, []);

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Award className="w-6 h-6 text-primary"/>Athlete of the Week</CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center h-48">
                    <Loader2 className="w-8 h-8 animate-spin"/>
                </CardContent>
            </Card>
        );
    }
    
    if (error) {
         return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Award className="w-6 h-6 text-destructive"/>Athlete of the Week</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col justify-center items-center h-48 text-destructive">
                    <AlertTriangle className="w-8 h-8 mb-2"/>
                    <p>{error}</p>
                </CardContent>
            </Card>
        );
    }

    if (!athlete) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Award className="w-6 h-6 text-primary"/>Athlete of the Week</CardTitle>
                    <CardDescription>Check back soon for our next featured athlete!</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center items-center h-48">
                    <p className="text-muted-foreground">No athlete featured right now.</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Award className="w-6 h-6 text-primary"/>Athlete of the Week</CardTitle>
                <CardDescription>Our featured high school athlete from the Monroe area.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-col items-center text-center gap-4">
                    <Image 
                        src={athlete.imageUrl}
                        alt={athlete.name}
                        width={200}
                        height={200}
                        className="rounded-lg border-2 border-primary/50 aspect-square object-cover object-top shadow-lg"
                    />
                    <div className="flex flex-col">
                        <h3 className="text-2xl font-bold">{athlete.name}</h3>
                        <p className="text-lg text-primary font-semibold">{athlete.school}</p>
                         <div className="mt-2 w-full bg-gradient-to-r from-background via-muted/50 to-background p-2 rounded-lg border">
                            <p className="font-medium">
                                {athlete.stats}
                            </p>
                        </div>
                    </div>
                </div>

                {athlete.article && (
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="secondary" className="w-full">Read Full Article</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{athlete.name} - Athlete of the Week</DialogTitle>
                            </DialogHeader>
                             <ScrollArea className="max-h-[60vh] pr-4">
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <Image 
                                        src={athlete.imageUrl}
                                        alt={athlete.name}
                                        width={150}
                                        height={150}
                                        className="rounded-md object-cover aspect-square self-start"
                                    />
                                    <p className="whitespace-pre-wrap text-muted-foreground">{athlete.article}</p>
                                </div>
                            </ScrollArea>
                        </DialogContent>
                    </Dialog>
                )}
            </CardContent>
        </Card>
    )

}

const ShowCredits = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Mic className="w-6 h-6 text-primary" />
                    Show Credits
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-lg font-semibold">The Morning Drive</p>
                <p className="text-muted-foreground">with Aaron Dietrich and Jake Martin</p>
            </CardContent>
        </Card>
    );
}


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
            <ShowCredits />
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
