
"use client";

import { useState, useEffect } from 'react';
import { Upload, Music, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { uploadSong, type SongMetadata } from '@/services/music-service';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import AdminLogin from '@/components/admin-login';

function AdminDashboard() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };
  
  const resetForm = () => {
      setFile(null);
      setTitle('');
      setArtist('');
      const fileInput = document.getElementById('audio-file') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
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
    setUploadProgress(0);
    
    const fileToUpload = file;
    const metadata: Omit<SongMetadata, 'url' | 'id'> = { title, artist };

    resetForm();

    try {
      await uploadSong(fileToUpload, metadata, (progress) => {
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
      setTimeout(() => {
          setIsUploading(false);
          setUploadProgress(0);
      }, 2000);
    }
  };

  return (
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


export default function AdminPage() {
    const { user, loading, auth } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);
    
    if (loading) {
      return (
        <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
          <Header />
          <main className="flex-1 p-4 md:p-8 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" />
          </main>
        </div>
      );
    }
    
    if (user?.email !== 'admin@hofe.radio') {
      return (
        <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
            <Header />
            <main className="flex-1 p-4 md:p-8 flex items-center justify-center">
                <AdminLogin auth={auth} onLoginSuccess={() => router.refresh()}/>
            </main>
        </div>
      )
    }


    return (
        <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
            <Header />
            <main className="flex-1 p-4 md:p-8 flex items-center justify-center">
                <AdminDashboard />
            </main>
        </div>
    );
}
