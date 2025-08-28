
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, SkipForward, Radio } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { onPlayerStateChange, advanceToNextSong, LivePlayerState } from '@/services/player-state-service';
import { SongMetadata } from '@/services/music-service';

const ADMIN_EMAIL = "admin@hofe.radio";

export default function AdminPlayerPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [playerState, setPlayerState] = useState<LivePlayerState | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSkipping, setIsSkipping] = useState(false);

    useEffect(() => {
        if (!authLoading) {
            if (!user || user.email !== ADMIN_EMAIL) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            } else {
                const unsubscribe = onPlayerStateChange(setPlayerState, (err) => {
                    console.error("Failed to listen to player state", err);
                    toast({ variant: 'destructive', title: 'Error', description: 'Could not connect to live player state.' });
                });
                 setIsLoading(false);
                return () => unsubscribe();
            }
        }
    }, [user, authLoading, router, toast]);

    const handleSkip = async () => {
        setIsSkipping(true);
        try {
            await advanceToNextSong(playerState?.currentSong?.id);
            toast({ title: 'Success', description: 'Skipped to the next song for all listeners.' });
        } catch (error) {
             console.error("Failed to skip song", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not skip song.' });
        } finally {
            setIsSkipping(false);
        }
    }


    if (authLoading || isLoading || !user || user.email !== ADMIN_EMAIL) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    const song = playerState?.currentSong;

    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1 container mx-auto p-4 md:p-8">
                <Card className="max-w-md mx-auto">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-2xl">
                            <Radio className="w-6 h-6" />
                            Live Player Control
                        </CardTitle>
                        <CardDescription>Monitor the live player and control the playlist.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4 text-center">
                            <h3 className="text-muted-foreground">NOW PLAYING</h3>
                             {song ? (
                                <div className="flex flex-col items-center gap-4">
                                     <Image 
                                        src={song.artistImageUrl || `https://picsum.photos/seed/${song.id}/200/200`}
                                        alt={song.artist}
                                        width={150}
                                        height={150}
                                        className="rounded-md object-cover shadow-lg"
                                    />
                                    <div>
                                        <p className="font-bold text-xl">{song.title}</p>
                                        <p className="text-muted-foreground">{song.artist}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-48">
                                    <Loader2 className="w-8 h-8 animate-spin" />
                                    <p className="text-muted-foreground mt-2">Waiting for station to start...</p>
                                </div>
                            )}

                            <Button onClick={handleSkip} disabled={isSkipping || !song} size="lg" className="w-full">
                                {isSkipping ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <SkipForward className="mr-2 h-4 w-4" />}
                                Skip to Next Song
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

