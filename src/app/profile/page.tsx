
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { getFavoriteSongs, SongMetadata } from '@/services/music-service';
import Header from '@/components/header';
import { Loader2, Music, UserCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const [favoriteSongs, setFavoriteSongs] = useState<SongMetadata[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      const fetchFavorites = async () => {
        try {
          const songs = await getFavoriteSongs(user.uid);
          setFavoriteSongs(songs);
        } catch (error) {
          console.error("Failed to fetch favorite songs:", error);
        } finally {
          setLoadingSongs(false);
        }
      };
      fetchFavorites();
    }
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="flex items-center gap-4 mb-8">
            <Avatar className="h-20 w-20">
                <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? "User"} />
                <AvatarFallback>
                    <UserCircle className="h-12 w-12" />
                </AvatarFallback>
            </Avatar>
            <div>
                <h1 className="text-3xl font-bold">{user.displayName}</h1>
                <p className="text-muted-foreground">{user.email}</p>
            </div>
        </div>
        
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Music className="w-6 h-6" />
                    Favorite Songs
                </CardTitle>
                <CardDescription>Your personal collection of favorite tracks from HOFE Radio.</CardDescription>
            </CardHeader>
            <CardContent>
                {loadingSongs ? (
                    <div className="flex justify-center items-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : favoriteSongs.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Title</TableHead>
                                <TableHead>Artist</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {favoriteSongs.map((song) => (
                                <TableRow key={song.id}>
                                    <TableCell className="font-medium">{song.title}</TableCell>
                                    <TableCell>{song.artist}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="text-center py-8 text-muted-foreground">
                        <p>You haven't favorited any songs yet.</p>
                        <p>Click the heart icon on the player to add songs here!</p>
                    </div>
                )}
            </CardContent>
        </Card>
      </main>
    </div>
  );
}

