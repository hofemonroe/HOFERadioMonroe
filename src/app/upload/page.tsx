
"use client";

import { useState, useEffect } from 'react';
import { Upload, Music, Loader2, Image as ImageIcon } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { uploadSongWithArtistImage, type SongMetadata } from '@/services/music-service';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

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
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user || user.email !== ADMIN_EMAIL) {
        toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
        router.push('/');
      }
    }
  }, [user, loading, router, toast]);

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
    
    const metadata: Omit<SongMetadata, 'url' | 'id'> = { title, artist };

    try {
      await uploadSongWithArtistImage(songFile, artistImageFile, metadata, (progress) => {
        setUploadProgress(progress);
      });
      toast({
        title: 'Upload Successful',
        description: `"${metadata.title}" by ${metadata.artist} has been uploaded.`,
      });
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
  
  if (loading || !user || user.email !== ADMIN_EMAIL) {
    return (
        <div className="flex justify-center items-center min-h-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  return (
    <Card className="w-full max-w-lg">
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Upload className="w-6 h-6" />
                Admin Dashboard
            </CardTitle>
            <CardDescription>
                Add a new song to the HOFE Radio library. The song will be available for random streaming.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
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
                <div className="space-y-2">
                    <Label htmlFor="audio-file">Audio File (Required)</Label>
                    <Input
                        id="audio-file"
                        type="file"
                        accept="audio/*"
                        onChange={handleSongFileChange}
                        disabled={isUploading}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="artist-image-file">Artist Image (Optional)</Label>
                    <Input
                        id="artist-image-file"
                        type="file"
                        accept="image/*"
                        onChange={handleArtistImageFileChange}
                        disabled={isUploading}
                    />
                </div>
                {artistImagePreview && (
                    <div className="flex flex-col items-center">
                        <Label className="mb-2">Artist Image Preview</Label>
                        <Image src={artistImagePreview} alt="Artist preview" width={100} height={100} className="rounded-md object-cover aspect-square"/>
                    </div>
                )}
                {isUploading && (
                    <div className="space-y-2">
                        <Label>Upload Progress</Label>
                        <Progress value={uploadProgress} />
                        <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress)}%</p>
                    </div>
                )}
                <Button type="submit" className="w-full" disabled={isUploading}>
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
  );
}


export default function UploadPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
            <Header />
            <main className="flex-1 p-4 md:p-8 flex items-center justify-center">
                <UploadDashboard />
            </main>
        </div>
    );
}
