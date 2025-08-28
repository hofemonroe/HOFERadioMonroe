
"use client";

import { useEffect, useState, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { getFavoriteSongs, SongMetadata } from '@/services/music-service';
import { updateUserProfile } from '@/services/user-service';
import Header from '@/components/header';
import { Loader2, Music, UserCircle, Edit, Save, UploadCloud } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ImageCropper } from '@/components/image-cropper';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function ProfilePage() {
  const { user, loading: authLoading, setUser } = useAuth();
  const [favoriteSongs, setFavoriteSongs] = useState<SongMetadata[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  // Cropper state
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [isCropperOpen, setIsCropperOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      const fetchFavorites = async () => {
        setLoadingSongs(true);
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

  // This effect resets the local form state when editing is cancelled or finished.
  useEffect(() => {
    if (!isEditing && user) {
        setDisplayName(user.displayName || '');
        setAvatarFile(null); // Clear the staged file
    }
  }, [isEditing, user]);

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    if(e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener('load', () => {
          setImageToCrop(reader.result as string | null);
      });
      reader.readAsDataURL(file);
      setIsCropperOpen(true);
      // Clear the input value to allow re-selecting the same file
      e.target.value = '';
    }
  }

  const handleCroppedImage = (file: File) => {
    setAvatarFile(file);
    setImageToCrop(null);
    setIsCropperOpen(false);
  };

  const handleProfileSave = async () => {
    if (!user) return;
    
    // Only proceed if there are actual changes
    if (displayName === user.displayName && !avatarFile) {
        setIsEditing(false);
        return;
    }

    setIsSaving(true);
    try {
      const updatedUser = await updateUserProfile(user, {
        displayName: displayName,
        photoFile: avatarFile
      });
      // This updates the central user state. The UI will react to this change.
      setUser(updatedUser); 
      toast({ title: "Profile Updated", description: "Your changes have been saved." });
      setIsEditing(false); // This will trigger the useEffect to clean up the form state.
    } catch(error) {
      console.error("Failed to update profile", error);
      toast({ variant: 'destructive', title: "Update Failed", description: "Could not save your profile." });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  if (authLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  // Logic to determine the avatar to display.
  // 1. If a new avatar file is staged for upload, show its local preview.
  // 2. Otherwise, show the user's current photoURL from the auth context.
  const currentAvatar = avatarFile ? URL.createObjectURL(avatarFile) : user.photoURL;

  return (
    <>
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-1 container mx-auto p-4 md:p-8">
          <Card className="max-w-4xl mx-auto">
              <CardHeader>
                  <div className="flex justify-between items-center">
                      <CardTitle className="text-3xl">Your Profile</CardTitle>
                      {!isEditing && (
                        <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                            <Edit className="w-5 h-5" />
                            <span className="sr-only">Edit Profile</span>
                        </Button>
                      )}
                  </div>
              </CardHeader>
              <CardContent className="grid md:grid-cols-3 gap-8">
                  <div className="md:col-span-1 flex flex-col items-center gap-4">
                       <div className="relative group">
                          <Avatar className="h-32 w-32">
                              <AvatarImage src={currentAvatar || undefined} alt={user.displayName || "User"} />
                              <AvatarFallback>
                                  <UserCircle className="h-20 w-20" />
                              </AvatarFallback>
                          </Avatar>
                          {isEditing && (
                              <Label htmlFor="avatar-upload" className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                                  <UploadCloud className="w-8 h-8 text-white" />
                                  <Input id="avatar-upload" type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} disabled={isSaving} />
                              </Label>
                          )}
                      </div>
                      {isEditing ? (
                          <div className="w-full space-y-2 text-left">
                              <Label htmlFor="displayName">Display Name</Label>
                              <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled={isSaving}/>
                              <div className="flex flex-col gap-2">
                                <Button onClick={handleProfileSave} className="w-full" disabled={isSaving}>
                                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                                    Save Changes
                                </Button>
                                <Button variant="ghost" onClick={handleCancelEdit} disabled={isSaving}>Cancel</Button>
                              </div>
                          </div>
                      ) : (
                          <div className="text-center">
                              <h1 className="text-2xl font-bold">{user.displayName}</h1>
                              <p className="text-muted-foreground">{user.email}</p>
                          </div>
                      )}
                  </div>

                  <div className="md:col-span-2">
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
                  </div>
              </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={isCropperOpen} onOpenChange={(open) => {
          if (!open) {
            setImageToCrop(null);
          }
          setIsCropperOpen(open);
        }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adjust Profile Picture</DialogTitle>
          </DialogHeader>
          {imageToCrop && (
            <ImageCropper
              imageSrc={imageToCrop}
              onCropComplete={handleCroppedImage}
              onCancel={() => {
                setIsCropperOpen(false);
                setImageToCrop(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
