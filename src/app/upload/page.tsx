
"use client";

import { useState, useEffect, useCallback } from 'react';
import { Upload, Music, Loader2, Image as ImageIcon, Trash2, AlertTriangle } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { uploadSongWithArtistImage, getSongs, deleteSong, type SongMetadata } from '@/services/music-service';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


const ADMIN_EMAIL = "admin@hofe.radio";

function UploadDashboard() {
  const [songFile, setSongFile] = useState<File | null>(null);
  const [artistImageFile, setArtistImageFile] = useState<File | null>(null);
  const [artistImagePreview, setArtistImagePreview] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  
  const [songs, setSongs] = useState<SongMetadata[]>([]);
  const [isLoadingSongs, setIsLoadingSongs] = useState(true);

  const fetchSongs = useCallback(async () => {
    try {
      setIsLoadingSongs(true);
      const fetchedSongs = await getSongs();
      setSongs(fetchedSongs);
    } catch (error) {
      console.error("Failed to fetch songs:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch song library.' });
    } finally {
      setIsLoadingSongs(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSongs();
  }, [fetchSongs]);


  const handleSongFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSongFile(e.target.files[0]);
    }
  };

  const handleArtistImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        setArtistImageFile(file);
        setArtistImagePreview(URL.createObjectURL(file));
    }
  }
  
  const resetForm = () => {
      setSongFile(null);
      setArtistImageFile(null);
      setArtistImagePreview(null);
      setTitle('');
      setArtist('');
      const songFileInput = document.getElementById('audio-file') as HTMLInputElement;
      if (songFileInput) songFileInput.value = '';
      const artistImageInput = document.getElementById('artist-image-file') as HTMLInputElement;
      if (artistImageInput) artistImageInput.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songFile || !title || !artist) {
      toast({
        variant: 'destructive',
        title: 'Missing fields',
        description: 'Please fill out song title, artist name, and select a song file.',
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    
    const metadata: Omit<SongMetadata, 'id' | 'url' | 'artistImageUrl' | 'songPath' | 'artistImagePath'> = { title, artist };

    try {
      await uploadSongWithArtistImage(songFile, artistImageFile, metadata, (progress) => {
        setUploadProgress(progress);
      });
      toast({
        title: 'Upload Successful',
        description: `"${metadata.title}" by ${metadata.artist} has been uploaded.`,
      });
      fetchSongs(); // Refresh song list
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: `Could not upload the song. ${errorMessage}`,
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      resetForm();
    }
  };

  const handleDeleteSong = async (songToDelete: SongMetadata) => {
    try {
      await deleteSong(songToDelete);
      toast({
        title: 'Song Deleted',
        description: `"${songToDelete.title}" has been removed from the library.`,
      });
      fetchSongs(); // Refresh the list
    } catch (error) {
      console.error("Failed to delete song:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        variant: 'destructive',
        title: 'Deletion Failed',
        description: errorMessage,
      });
    }
  };

  return (
    <div className="w-full max-w-4xl space-y-8">
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-2xl">
                    <Upload className="w-6 h-6" />
                    Upload New Song
                </CardTitle>
                <CardDescription>
                    Add a new song to the HOFE Radio library. It will become available for random streaming.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="title">Song Title</Label>
                            <Input
                                id="title"
                                placeholder="e.g., Midnight Groove"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                disabled={isUploading}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="artist">Artist Name</Label>
                            <Input
                                id="artist"
                                placeholder="e.g., DJ Electron"
                                value={artist}
                                onChange={(e) => setArtist(e.target.value)}
                                disabled={isUploading}
                            />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="audio-file">Audio File (Required)</Label>
                            <Input
                                id="audio-file"
                                type="file"
                                accept="audio/*"
                                onChange={handleSongFileChange}
                                disabled={isUploading}
                            />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="artist-image-file">Artist Image (Optional)</Label>
                            <Input
                                id="artist-image-file"
                                type="file"
                                accept="image/*"
                                onChange={handleArtistImageFileChange}
                                disabled={isUploading}
                            />
                        </div>
                    </div>
                    
                    <div className="flex flex-col items-center gap-4">
                        {artistImagePreview && (
                            <div className="flex flex-col items-center">
                                <Label className="mb-2">Artist Image Preview</Label>
                                <Image src={artistImagePreview} alt="Artist preview" width={100} height={100} className="rounded-md object-cover aspect-square"/>
                            </div>
                        )}
                        {isUploading && (
                            <div className="space-y-2 w-full">
                                <Label>Upload Progress</Label>
                                <Progress value={uploadProgress} />
                                <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress)}%</p>
                            </div>
                        )}
                    </div>

                    <Button type="submit" className="w-full" size="lg" disabled={isUploading}>
                        {isUploading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Uploading...
                            </>
                        ) : (
                            <>
                                <Music className="mr-2 h-4 w-4" />
                                Upload Song
                            </>
                        )}
                    </Button>
                </form>
            </CardContent>
        </Card>

        <Separator />

        <Card>
            <CardHeader>
                <CardTitle className="text-2xl">Manage Uploads</CardTitle>
                <CardDescription>Review and delete existing songs from the library.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoadingSongs ? (
                    <div className="flex justify-center items-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : songs.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="hidden md:table-cell">Title</TableHead>
                                <TableHead className="hidden md:table-cell">Artist</TableHead>
                                <TableHead className="md:hidden">Song</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {songs.map((song) => (
                                <TableRow key={song.id}>
                                    <TableCell className="font-medium hidden md:table-cell">{song.title}</TableCell>
                                    <TableCell className="hidden md:table-cell">{song.artist}</TableCell>
                                    <TableCell className="font-medium md:hidden">
                                        <div>{song.title}</div>
                                        <div className="text-sm text-muted-foreground">{song.artist}</div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="flex items-center gap-2">
                                                        <AlertTriangle className="text-destructive"/> Are you absolutely sure?
                                                    </AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete the song
                                                        <span className="font-bold"> "{song.title}" by {song.artist} </span> 
                                                        and remove its files from the server.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteSong(song)}>
                                                        Yes, delete song
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                    <div className="text-center py-8 text-muted-foreground">
                        <p>No songs found in the library.</p>
                        <p>Use the form above to upload the first one!</p>
                    </div>
                )}
            </CardContent>
        </Card>
    </div>
  );
}


export default function UploadPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        if (!loading) {
          if (!user || user.email !== ADMIN_EMAIL) {
            toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
            router.push('/');
          }
        }
    }, [user, loading, router, toast]);

    if (loading || !user || user.email !== ADMIN_EMAIL) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    return (
        <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
            <Header />
            <main className="flex-1 p-4 md:p-8 flex justify-center">
                <UploadDashboard />
            </main>
        </div>
    );
}

    