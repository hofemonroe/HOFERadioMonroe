
"use client";

import { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { Upload, Music, Loader2, Trash2, AlertTriangle, Heart, Play } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { uploadSongWithArtistImage, getSongs, deleteSong, type SongMetadata, CreatableSong } from '@/services/music-service';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


// Function to get audio duration from a file on the client-side
const getAudioDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
        const audio = document.createElement('audio');
        audio.src = URL.createObjectURL(file);
        audio.addEventListener('loadedmetadata', () => {
            resolve(audio.duration);
            URL.revokeObjectURL(audio.src);
        }, { once: true });
    });
};


// Component for the upload form
const UploadForm = ({ onUploadSuccess, isUploading, setIsUploading, uploadProgress, setUploadProgress }: {
    onUploadSuccess: () => void;
    isUploading: boolean;
    setIsUploading: React.Dispatch<React.SetStateAction<boolean>>;
    uploadProgress: number;
    setUploadProgress: React.Dispatch<React.SetStateAction<number>>;
}) => {
    const [songFile, setSongFile] = useState<File | null>(null);
    const [artistImageFile, setArtistImageFile] = useState<File | null>(null);
    const [artistImagePreview, setArtistImagePreview] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [artist, setArtist] = useState('');
    const { toast } = useToast();

    const handleSongFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setSongFile(e.target.files[0]);
    };

    const handleArtistImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            setArtistImageFile(file);
            setArtistImagePreview(URL.createObjectURL(file));
        }
    };

    const resetForm = () => {
        setSongFile(null);
        setArtistImageFile(null);
        setArtistImagePreview(null);
        setTitle('');
        setArtist('');
        (document.getElementById('audio-file') as HTMLInputElement).value = '';
        (document.getElementById('artist-image-file') as HTMLInputElement).value = '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!songFile || !title || !artist) {
            toast({ variant: 'destructive', title: 'Missing fields', description: 'Please fill out song title, artist name, and select a song file.' });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        
        try {
            const duration = await getAudioDuration(songFile);
            
            const metadata: CreatableSong = { 
                title, 
                artist,
                duration,
                likeCount: 0,
                streamCount: 0,
             };

            await uploadSongWithArtistImage(songFile, artistImageFile, metadata, setUploadProgress);
            toast({ title: 'Upload Successful', description: `"${metadata.title}" by ${metadata.artist} has been uploaded.` });
            onUploadSuccess();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({ variant: 'destructive', title: 'Upload Failed', description: `Could not upload the song. ${errorMessage}` });
        } finally {
            setIsUploading(false);
            resetForm();
        }
    };

    return (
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
                            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={isUploading} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="artist">Artist Name</Label>
                            <Input id="artist" value={artist} onChange={(e) => setArtist(e.target.value)} disabled={isUploading} />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="audio-file">Audio File (Required)</Label>
                            <Input id="audio-file" type="file" accept="audio/*" onChange={handleSongFileChange} disabled={isUploading} />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="artist-image-file">Artist Image (Optional)</Label>
                            <Input id="artist-image-file" type="file" accept="image/*" onChange={handleArtistImageFileChange} disabled={isUploading} />
                        </div>
                    </div>
                    {artistImagePreview && (
                        <div className="flex flex-col items-center">
                            <Label className="mb-2">Artist Image Preview</Label>
                            <Image src={artistImagePreview} alt="Artist preview" width={100} height={100} className="rounded-md object-cover aspect-square" />
                        </div>
                    )}
                    {isUploading && (
                        <div className="space-y-2 w-full">
                            <Label>Upload Progress</Label>
                            <Progress value={uploadProgress} />
                            <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress)}%</p>
                        </div>
                    )}
                    <Button type="submit" className="w-full" size="lg" disabled={isUploading}>
                        {isUploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</> : <><Music className="mr-2 h-4 w-4" /> Upload Song</>}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

// Component for the song list
const SongList = ({ songs, isLoading, onSongDeleted }: { songs: SongMetadata[]; isLoading: boolean; onSongDeleted: () => void; }) => {
    const { toast } = useToast();

    const handleDeleteSong = async (songToDelete: SongMetadata) => {
        try {
            await deleteSong(songToDelete);
            toast({ title: 'Song Deleted', description: `"${songToDelete.title}" has been removed from the library.` });
            onSongDeleted();
        } catch (error) {
            console.error("Failed to delete song:", error);
            toast({ variant: 'destructive', title: 'Deletion Failed', description: error instanceof Error ? error.message : "An unknown error occurred." });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-2xl">Manage Uploads</CardTitle>
                <CardDescription>Review and delete existing songs from the library.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : songs.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Song</TableHead>
                                <TableHead className="text-center">Streams</TableHead>
                                <TableHead className="text-center">Likes</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {songs.map((song) => (
                                <TableRow key={song.id}>
                                    <TableCell className="font-medium">
                                        <div>{song.title}</div>
                                        <div className="text-sm text-muted-foreground">{song.artist}</div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            <Play className="h-3 w-3 text-muted-foreground"/>
                                            {song.streamCount || 0}
                                        </div>
                                    </TableCell>
                                     <TableCell className="text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            <Heart className="h-3 w-3 text-muted-foreground"/>
                                            {song.likeCount || 0}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon"><Trash2 className="h-4 w-4" /></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive" /> Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>This will permanently delete "{song.title}" and remove its files.</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteSong(song)}>Yes, delete song</AlertDialogAction>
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
                        <p>No songs found in the library. Use the form above to upload one!</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default function UploadPage() {
    const { user, loading: authLoading, isAdmin } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [songs, setSongs] = useState<SongMetadata[]>([]);
    const [isLoadingSongs, setIsLoadingSongs] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const fetchSongs = useCallback(async () => {
        setIsLoadingSongs(true);
        try {
            const fetchedSongs = await getSongs();
            fetchedSongs.sort((a,b) => (b.streamCount || 0) - (a.streamCount || 0));
            setSongs(fetchedSongs);
        } catch (error) {
            console.error("Failed to fetch songs:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch song library. Check backend permissions.' });
        } finally {
            setIsLoadingSongs(false);
        }
    }, [toast]);

    useEffect(() => {
        if (!authLoading) {
            if (!isAdmin) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            } else {
                fetchSongs();
            }
        }
    }, [user, authLoading, router, toast, fetchSongs, isAdmin]);
    

    if (authLoading || !isAdmin) {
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
                <div className="w-full max-w-4xl space-y-8">
                   <UploadForm 
                        onUploadSuccess={fetchSongs}
                        isUploading={isUploading}
                        setIsUploading={setIsUploading}
                        uploadProgress={uploadProgress}
                        setUploadProgress={setUploadProgress}
                   />
                    <Separator />
                    <SongList 
                        songs={songs}
                        isLoading={isLoadingSongs}
                        onSongDeleted={fetchSongs}
                    />
                </div>
            </main>
        </div>
    );
}

    