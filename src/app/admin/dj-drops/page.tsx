
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { UploadCloud, Loader2, Trash2, Music, AlertTriangle } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DjDrop, getDjDrops, uploadDjDrop, deleteDjDrop } from '@/services/dj-drop-service';
import { Separator } from '@/components/ui/separator';

const UploadDropForm = ({ onUploadSuccess, isUploading, setIsUploading, uploadProgress, setUploadProgress }: {
    onUploadSuccess: () => void;
    isUploading: boolean;
    setIsUploading: React.Dispatch<React.SetStateAction<boolean>>;
    uploadProgress: number;
    setUploadProgress: React.Dispatch<React.SetStateAction<number>>;
}) => {
    const [dropFile, setDropFile] = useState<File | null>(null);
    const { toast } = useToast();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setDropFile(e.target.files[0]);
    };

    const resetForm = () => {
        setDropFile(null);
        (document.getElementById('drop-file') as HTMLInputElement).value = '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!dropFile) {
            toast({ variant: 'destructive', title: 'Missing File', description: 'Please select an audio file to upload.' });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            await uploadDjDrop(dropFile, setUploadProgress);
            toast({ title: 'Upload Successful', description: `"${dropFile.name}" has been uploaded.` });
            onUploadSuccess();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({ variant: 'destructive', title: 'Upload Failed', description: `Could not upload the DJ drop. ${errorMessage}` });
        } finally {
            setIsUploading(false);
            resetForm();
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-2xl">
                    <UploadCloud className="w-6 h-6" />
                    Upload DJ Drop
                </CardTitle>
                <CardDescription>
                    Add a new DJ drop. It may be played randomly before songs on the station.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="drop-file">Audio File (MP3, WAV, etc.)</Label>
                        <Input id="drop-file" type="file" accept="audio/*" onChange={handleFileChange} disabled={isUploading} />
                    </div>
                    {isUploading && (
                        <div className="space-y-2 w-full">
                            <Label>Upload Progress</Label>
                            <Progress value={uploadProgress} />
                            <p className="text-sm text-muted-foreground text-center">{Math.round(uploadProgress)}%</p>
                        </div>
                    )}
                    <Button type="submit" className="w-full" size="lg" disabled={isUploading}>
                        {isUploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</> : <><Music className="mr-2 h-4 w-4" /> Upload Drop</>}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

const DropList = ({ drops, isLoading, onDropDeleted }: { drops: DjDrop[]; isLoading: boolean; onDropDeleted: () => void; }) => {
    const { toast } = useToast();

    const handleDelete = async (dropToDelete: DjDrop) => {
        try {
            await deleteDjDrop(dropToDelete);
            toast({ title: 'Drop Deleted', description: `"${dropToDelete.name}" has been removed.` });
            onDropDeleted();
        } catch (error) {
            console.error("Failed to delete drop:", error);
            toast({ variant: 'destructive', title: 'Deletion Failed', description: error instanceof Error ? error.message : "An unknown error occurred." });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-2xl">Manage DJ Drops</CardTitle>
                <CardDescription>Review and delete existing DJ drops from the library.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : drops.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>File Name</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {drops.map((drop) => (
                                <TableRow key={drop.id}>
                                    <TableCell className="font-medium">{drop.name}</TableCell>
                                    <TableCell className="text-right">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon"><Trash2 className="h-4 w-4" /></Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="text-destructive" /> Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>This will permanently delete the DJ drop "{drop.name}".</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(drop)}>Yes, delete it</AlertDialogAction>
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
                        <p>No DJ drops found. Use the form above to upload one!</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};


export default function AdminDjDropsPage() {
    const { user, loading: authLoading, isAdmin } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [drops, setDrops] = useState<DjDrop[]>([]);
    const [isLoadingDrops, setIsLoadingDrops] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const fetchDrops = useCallback(async () => {
        setIsLoadingDrops(true);
        try {
            const fetchedDrops = await getDjDrops();
            setDrops(fetchedDrops);
        } catch (error) {
            console.error("Failed to fetch DJ drops:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch DJ drops.' });
        } finally {
            setIsLoadingDrops(false);
        }
    }, [toast]);

    useEffect(() => {
        if (!authLoading) {
            if (!isAdmin) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            } else {
                fetchDrops();
            }
        }
    }, [user, authLoading, router, toast, fetchDrops, isAdmin]);

    if (authLoading || !isAdmin) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1 p-4 md:p-8 flex justify-center">
                <div className="w-full max-w-4xl space-y-8">
                   <UploadDropForm
                        onUploadSuccess={fetchDrops}
                        isUploading={isUploading}
                        setIsUploading={setIsUploading}
                        uploadProgress={uploadProgress}
                        setUploadProgress={setUploadProgress}
                   />
                    <Separator />
                    <DropList 
                        drops={drops}
                        isLoading={isLoadingDrops}
                        onDropDeleted={fetchDrops}
                    />
                </div>
            </main>
        </div>
    );
}
