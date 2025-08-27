
"use client";

import { useState, useEffect } from 'react';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { Loader2, Music, Heart, Trash2 } from 'lucide-react';
import { getFavoriteSongs, SongMetadata, toggleFavoriteSong } from '@/services/music-service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export default function ProfilePage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [favoriteSongs, setFavoriteSongs] = useState<SongMetadata[]>([]);
    const [isLoadingSongs, setIsLoadingSongs] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user) {
            const fetchFavorites = async () => {
                setIsLoadingSongs(true);
                try {
                    const songs = await getFavoriteSongs(user.uid);
                    setFavoriteSongs(songs);
                } catch (error) {
                    toast({
                        variant: 'destructive',
                        title: 'Error fetching favorites',
                        description: 'Could not load your favorite songs.'
                    })
                } finally {
                    setIsLoadingSongs(false);
                }
            };
            fetchFavorites();
        }
    }, [user, toast]);
    
    const handleRemoveFavorite = async (songId: string) => {
        if (!user) return;
        try {
            await toggleFavoriteSong(user.uid, songId);
            setFavoriteSongs(favoriteSongs.filter(song => song.id !== songId));
            toast({
                title: 'Removed from favorites'
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to remove song from favorites.'
            });
        }
    }

    if (loading || !user) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="w-16 h-16 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
            <Header />
            <main className="flex-1 p-4 md:p-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-2xl">
                            <Heart className="w-6 h-6" /> Your Favorite Songs
                        </CardTitle>
                        <CardDescription>
                            Here is a list of all the songs you've liked on HOFE Radio.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoadingSongs ? (
                            <div className="flex justify-center items-center py-8">
                                <Loader2 className="w-8 h-8 animate-spin" />
                            </div>
                        ) : favoriteSongs.length > 0 ? (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Title</TableHead>
                                        <TableHead>Artist</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {favoriteSongs.map((song) => (
                                        <TableRow key={song.id}>
                                            <TableCell className="font-medium">{song.title}</TableCell>
                                            <TableCell>{song.artist}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="icon" onClick={() => handleRemoveFavorite(song.id)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <Music className="w-12 h-12 mx-auto mb-4" />
                                <p>You haven't favorited any songs yet.</p>
                                <p>Click the heart icon on the player to save songs here.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
