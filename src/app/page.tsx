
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
                console.error("Failed to fetch athlete of the week:", err);
                setError("Could not load athlete data.");
            } finally {
                setLoading(false);
            }
        };
        fetchAthlete();
    }, []);

    const renderContent = () => {
        if (loading) {
            return <div className="flex justify-center items-center h-40"><Loader2 className="w-8 h-8 animate-spin" /></div>;
        }
        if (error) {
            return <div className="flex flex-col items-center justify-center h-40 text-destructive"><AlertTriangle className="w-8 h-8 mb-2" /><p>{error}</p></div>;
        }
        if (!athlete) {
            return <div className="text-center text-muted-foreground py-8">Check back soon for the next Athlete of the Week!</div>
        }
        return (
            <div className="flex flex-col md:flex-row gap-6 items-center">
                 <Image src={athlete.imageUrl} alt={athlete.name} width={150} height={150} className="rounded-lg object-cover object-top aspect-square shadow-md" />
                <div className="flex-1 text-center md:text-left">
                    <p className="font-bold text-xl">{athlete.name}</p>
                    <p className="text-md text-muted-foreground">{athlete.school}</p>
                    <p className="text-sm bg-secondary/50 rounded-md px-2 py-1 inline-block mt-2">{athlete.stats}</p>
                    {athlete.article && (
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="mt-4">Read Full Article</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{athlete.name} - Athlete of the Week</DialogTitle>
                                </DialogHeader>
                                <ScrollArea className="max-h-[60vh] pr-4">
                                   <div className="flex justify-center mb-4">
                                     <Image src={athlete.imageUrl} alt={athlete.name} width={200} height={200} className="rounded-lg object-cover object-top" />
                                   </div>
                                    <p className="text-muted-foreground whitespace-pre-wrap">{athlete.article}</p>
                                </ScrollArea>
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
            </div>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Award className="w-6 h-6 text-primary" />
                    Athlete of the Week
                </CardTitle>
            </CardHeader>
            <CardContent>
                {renderContent()}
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
        <div className="grid gap-8 md:grid-cols-2">
          <div className="md:col-span-1 flex flex-col gap-8">
            <LivePlayer />
          </div>
          <div className="md:col-span-1 flex flex-col gap-8">
            <LiveChat stationId="monroe" />
            <AthleteOfTheWeek />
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
            <PwaInstallGuide />
          </div>
        </div>
      </main>
    </div>
  );
}
