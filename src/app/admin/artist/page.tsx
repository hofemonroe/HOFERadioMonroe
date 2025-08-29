
"use client";

import { useState, useEffect, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Award, Save } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Artist, getArtistOfTheWeek, updateArtistOfTheWeek, UpdatableArtist } from '@/services/artist-service';


export default function AdminArtistPage() {
    const { user, loading: authLoading, isAdmin } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [artist, setArtist] = useState<Artist | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [name, setName] = useState('');
    const [school, setSchool] = useState('');
    const [stats, setStats] = useState('');
    const [article, setArticle] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    useEffect(() => {
        if (!authLoading) {
            if (!isAdmin) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            } else {
                fetchArtistData();
            }
        }
    }, [user, authLoading, router, toast, isAdmin]);

    const fetchArtistData = async () => {
        setIsLoading(true);
        try {
            const currentArtist = await getArtistOfTheWeek();
            if (currentArtist) {
                setArtist(currentArtist);
                setName(currentArtist.name);
                setSchool(currentArtist.school);
                setStats(currentArtist.stats);
                setArticle(currentArtist.article || '');
                setVideoUrl(currentArtist.videoUrl || '');
                setImagePreview(currentArtist.imageUrl);
            }
        } catch (error) {
            console.error("Failed to fetch artist data:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch artist data.' });
        } finally {
            setIsLoading(false);
        }
    };

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSaving(true);
        setUploadProgress(0);

        const updatedData: UpdatableArtist = {
            name,
            school,
            stats,
            article,
            videoUrl,
        };

        try {
            await updateArtistOfTheWeek(updatedData, imageFile, setUploadProgress);
            toast({ title: 'Success', description: 'Artist of the Month #1 updated successfully.' });
            fetchArtistData();
        } catch (error) {
            console.error("Failed to update artist:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to update Artist of the Month #1.' });
        } finally {
            setIsSaving(false);
            setImageFile(null); // Reset file input after submission
        }
    };

    if (authLoading || isLoading || !isAdmin) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1 container mx-auto p-4 md:p-8">
                <Card className="max-w-2xl mx-auto">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-2xl">
                            <Award className="w-6 h-6" />
                            Manage Artist of the Month #1
                        </CardTitle>
                        <CardDescription>Update the featured artist, their stats, article, and video.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Artist Name</Label>
                                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required disabled={isSaving} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="school">School</Label>
                                    <Input id="school" value={school} onChange={(e) => setSchool(e.target.value)} required disabled={isSaving} />
                                </div>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="stats">Key Stats</Label>
                                <Input id="stats" placeholder="e.g., QB | 18/25, 280 YDS, 3 TDs" value={stats} onChange={(e) => setStats(e.target.value)} required disabled={isSaving} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="article">Article</Label>
                                <Textarea
                                    id="article"
                                    value={article}
                                    onChange={(e) => setArticle(e.target.value)}
                                    placeholder="Write a short article about the artist's performance..."
                                    className="min-h-[150px]"
                                    disabled={isSaving}
                                />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="videoUrl">Video URL</Label>
                                <Input id="videoUrl" placeholder="e.g., https://www.youtube.com/watch?v=..." value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} disabled={isSaving} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="image">Artist Image</Label>
                                <Input id="image" type="file" accept="image/*" onChange={handleImageChange} disabled={isSaving} />
                                {imagePreview && <Image src={imagePreview} alt="Artist preview" width={200} height={200} className="rounded-md object-cover object-top mt-2 aspect-square" />}
                            </div>

                            {isSaving && <Progress value={uploadProgress} className="w-full mt-4" />}

                            <Button type="submit" disabled={isSaving} className="w-full" size="lg">
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Save Changes
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
