
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Loader2, AlertTriangle, Mic, Youtube, Video } from "lucide-react";
import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Artist, getArtistOfTheWeek } from "@/services/artist-service";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger }from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import PwaInstallGuide from "@/components/pwa-install-guide";
import { usePlayer } from "@/hooks/use-player";

function extractYouTubeVideoId(url: string): string | null {
    if (!url) return null;
    try {
        const urlObj = new URL(url);
        if (urlObj.hostname === 'youtu.be') {
            return urlObj.pathname.slice(1);
        }
        if (urlObj.hostname.includes('youtube.com')) {
            const videoId = urlObj.searchParams.get('v');
            if (videoId) return videoId;
        }
    } catch (e) {
        console.error("Invalid URL for YouTube extraction", e);
        return null;
    }
    return null;
}


const ArtistOfTheWeek = () => {
    const [artist, setArtist] = useState<Artist | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchArtist = async () => {
            try {
                const currentArtist = await getArtistOfTheWeek();
                setArtist(currentArtist);
            } catch (err) {
                console.error("Failed to fetch artist of the week:", err);
                setError("Could not load artist data.");
            } finally {
                setLoading(false);
            }
        };
        fetchArtist();
    }, []);
    
    const youtubeVideoId = artist?.videoUrl ? extractYouTubeVideoId(artist.videoUrl) : null;

    const renderContent = () => {
        if (loading) {
            return <div className="flex justify-center items-center h-40"><Loader2 className="w-8 h-8 animate-spin" /></div>;
        }
        if (error) {
            return <div className="flex flex-col items-center justify-center h-40 text-destructive"><AlertTriangle className="w-8 h-8 mb-2" /><p>{error}</p></div>;
        }
        if (!artist) {
            return <div className="text-center text-muted-foreground py-8">Check back soon for the next Artist of the Month #1!</div>
        }
        return (
            <div className="flex flex-col md:flex-row gap-6 items-center">
                 <Image src={artist.imageUrl} alt={artist.name} width={150} height={150} className="rounded-lg object-cover object-top aspect-square shadow-md" />
                <div className="flex-1 text-center md:text-left">
                    <p className="font-bold text-xl">{artist.name}</p>
                    <p className="text-md text-muted-foreground">{artist.school}</p>
                    <p className="text-sm bg-secondary/50 rounded-md px-2 py-1 inline-block mt-2">{artist.stats}</p>
                    <div className="flex gap-2 mt-4 justify-center md:justify-start">
                        {artist.article && (
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm">Read Full Article</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>{artist.name} - Artist of the Month #1</DialogTitle>
                                    </DialogHeader>
                                    <ScrollArea className="max-h-[60vh] pr-4">
                                       <div className="flex justify-center mb-4">
                                         <Image src={artist.imageUrl} alt={artist.name} width={200} height={200} className="rounded-lg object-cover object-top" />
                                       </div>
                                        <p className="text-muted-foreground whitespace-pre-wrap">{artist.article}</p>
                                    </ScrollArea>
                                </DialogContent>
                            </Dialog>
                        )}
                        {youtubeVideoId && (
                             <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="secondary" size="sm"><Video className="mr-2 h-4 w-4"/>Watch Video</Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-3xl">
                                    <DialogHeader>
                                        <DialogTitle>{artist.name} - Featured Video</DialogTitle>
                                    </DialogHeader>
                                     <div className="aspect-video overflow-hidden rounded-lg border">
                                        <iframe
                                            src={`https://www.youtube.com/embed/${youtubeVideoId}`}
                                            title="YouTube video player"
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                            allowFullScreen
                                            className="w-full h-full"
                                        ></iframe>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Award className="w-6 h-6 text-primary" />
                    Artist of the Month #1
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
            <ArtistOfTheWeek />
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
