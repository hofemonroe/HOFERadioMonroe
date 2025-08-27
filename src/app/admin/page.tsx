"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { uploadSong, type SongMetadata } from '@/services/music-service';
import { Loader2, Music, Upload } from 'lucide-react';
import Header from '@/components/header';

export default function AdminPage() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title || !artist) {
      toast({
        variant: 'destructive',
        title: 'Missing fields',
        description: 'Please fill out all fields and select a file.',
      });
      return;
    }

    setIsUploading(true);
    try {
      const metadata: Omit<SongMetadata, 'url' | 'id'> = { title, artist };
      await uploadSong(file, metadata);
      toast({
        title: 'Upload Successful',
        description: `"${title}" by ${artist} has been uploaded.`,
      });
      // Reset form
      setFile(null);
      setTitle('');
      setArtist('');
      // Optionally redirect or update a list of songs
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        variant: 'destructive',
        title: 'Upload Failed',
        description: `Could not upload the song. ${errorMessage}`,
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
        <Header />
        <main className="flex-1 p-4 md:p-8 flex items-center justify-center">
            <Card className="w-full max-w-lg">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Upload className="w-6 h-6" />
                        Upload Music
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
                            <Label htmlFor="audio-file">Audio File</Label>
                            <Input
                                id="audio-file"
                                type="file"
                                accept="audio/*"
                                onChange={handleFileChange}
                                disabled={isUploading}
                            />
                        </div>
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
        </main>
    </div>
  );
}
