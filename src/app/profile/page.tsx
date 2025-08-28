
"use client";

import { useEffect, useState, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { getFavoriteSongs, SongMetadata } from '@/services/music-service';
import Header from '@/components/header';
import { Loader2, Music, UserCircle, Edit, Save, UploadCloud, ImagePlus, X, Play } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ImageCropper } from '@/components/image-cropper';
import { Textarea } from '@/components/ui/textarea';
import { getUserProfile, updateUserProfile, UserProfileData } from '@/services/user-profile-service';
import Image from 'next/image';
import { usePlayer } from '@/hooks/use-player';

export default function ProfilePage() {
  const { user, loading: authLoading, setUser } = useAuth();
  const player = usePlayer();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [favoriteSongs, setFavoriteSongs] = useState<SongMetadata[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingSongs, setLoadingSongs] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  
  // Editable fields state
  const [displayName, setDisplayName] = useState('');
  const [status, setStatus] = useState('');
  const [bio, setBio] = useState('');
  const [stagedAvatar, setStagedAvatar] = useState<File | null>(null);
  const [stagedPhotos, setStagedPhotos] = useState<(File | string)[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [isCropperOpen, setCropperOpen] = useState(false);
  const [cropperImageSrc, setCropperImageSrc] = useState<string | null>(null);
  const [cropperCallback, setCropperCallback] = useState<(file: File) => void>(() => {});

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      
      const fetchProfile = async () => {
        setLoadingProfile(true);
        try {
          const userProfile = await getUserProfile(user.uid);
          setProfile(userProfile);
          setStatus(userProfile?.status || '');
          setBio(userProfile?.bio || '');
          setStagedPhotos(userProfile?.photoGallery || []);
        } catch (error) {
          console.error("Failed to fetch user profile:", error);
        } finally {
          setLoadingProfile(false);
        }
      };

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

      fetchProfile();
      fetchFavorites();
    }
  }, [user]);

  const openEditor = () => {
    if (!user) return;
    setDisplayName(user.displayName || '');
    setStatus(profile?.status || '');
    setBio(profile?.bio || '');
    setStagedPhotos(profile?.photoGallery || []);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };
  
  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>, callback: (file: File) => void) => {
    if(e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        setCropperImageSrc(reader.result as string);
        setCropperCallback(() => callback);
        setCropperOpen(true);
      };
      reader.readAsDataURL(file);
      e.target.value = ''; // Reset input
    }
  };
  
  const handleAvatarCrop = (file: File) => {
    setStagedAvatar(file);
    setCropperOpen(false);
  }

  const handleGalleryCrop = (file: File) => {
    if (stagedPhotos.length < 4) {
      setStagedPhotos([...stagedPhotos, file]);
    } else {
      toast({ variant: 'destructive', title: "Gallery Full", description: "You can only upload 4 photos." });
    }
    setCropperOpen(false);
  };

  const removeStagedPhoto = (index: number) => {
    setStagedPhotos(stagedPhotos.filter((_, i) => i !== index));
  };


  const handleSaveProfile = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      const updatedProfile = await updateUserProfile(user, {
        displayName,
        status,
        bio,
        avatarFile: stagedAvatar,
        galleryFiles: stagedPhotos.filter(p => p instanceof File) as File[],
        existingGalleryUrls: stagedPhotos.filter(p => typeof p === 'string') as string[]
      });
      
      // Update local state after successful save
      setUser(updatedProfile.user);
      setProfile(updatedProfile.profile);
      setStagedPhotos(updatedProfile.profile.photoGallery);
      setStagedAvatar(null);

      toast({ title: "Profile Updated", description: "Your changes have been saved." });
      setIsEditing(false);
    } catch(error) {
      console.error("Failed to update profile", error);
      toast({ variant: 'destructive', title: "Update Failed", description: "Could not save your profile." });
    } finally {
      setIsSaving(false);
    }
  };


  if (authLoading || loadingProfile || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const isLoading = authLoading || loadingProfile;
  const currentPhotoGallery = isEditing ? stagedPhotos : (profile?.photoGallery || []);

  return (
    <>
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <main className="flex-1 container mx-auto p-4 md:p-8">
          <Card className="max-w-4xl mx-auto">
              <CardHeader>
                  <div className="flex justify-between items-start">
                      <div className="flex items-center gap-4">
                        <div className="relative group">
                          <Avatar className="h-24 w-24 md:h-32 md:w-32 border-2 border-primary/50">
                              <AvatarImage src={stagedAvatar ? URL.createObjectURL(stagedAvatar) : user.photoURL || undefined} alt={user.displayName || "User"} key={user.photoURL} />
                              <AvatarFallback><UserCircle className="h-20 w-20" /></AvatarFallback>
                          </Avatar>
                          {isEditing && (
                            <Label htmlFor="avatar-upload" className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                                <UploadCloud className="w-8 h-8 text-white" />
                                <Input id="avatar-upload" type="file" className="hidden" accept="image/*" onChange={(e) => handleFileSelect(e, handleAvatarCrop)} disabled={isSaving} />
                            </Label>
                          )}
                        </div>
                        <div className="space-y-1">
                          {isEditing ? (
                              <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled={isSaving} className="text-2xl font-bold h-auto p-1"/>
                          ) : (
                              <h1 className="text-3xl font-bold">{user.displayName}</h1>
                          )}
                           {isEditing ? (
                               <Input id="status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Set a status..." disabled={isSaving} className="text-muted-foreground p-1 h-auto" />
                           ) : (
                                <p className="text-lg text-muted-foreground">{profile?.status || 'No status set.'}</p>
                           )}
                           <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                      {!isEditing && (
                        <Button variant="outline" size="icon" onClick={openEditor}>
                            <Edit className="w-5 h-5" />
                            <span className="sr-only">Edit Profile</span>
                        </Button>
                      )}
                  </div>
              </CardHeader>
              <CardContent className="space-y-8">
                  
                  {/* Bio Section */}
                  <Card>
                    <CardHeader><CardTitle>Bio</CardTitle></CardHeader>
                    <CardContent>
                      {isEditing ? (
                        <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell everyone a little about yourself..." className="min-h-[100px]" disabled={isSaving}/>
                      ) : (
                        <p className="text-muted-foreground whitespace-pre-wrap">{profile?.bio || 'No bio yet.'}</p>
                      )}
                    </CardContent>
                  </Card>

                   {/* Photo Gallery Section */}
                   <Card>
                    <CardHeader>
                      <CardTitle>Photo Gallery</CardTitle>
                      {isEditing && <CardDescription>Add up to 4 photos to your gallery.</CardDescription>}
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {currentPhotoGallery.map((photo, index) => (
                          <div key={index} className="relative group aspect-square">
                            <Image src={typeof photo === 'string' ? photo : URL.createObjectURL(photo)} alt={`Gallery photo ${index + 1}`} fill className="rounded-md object-cover"/>
                            {isEditing && (
                               <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => removeStagedPhoto(index)}>
                                  <X className="h-4 w-4"/>
                               </Button>
                            )}
                          </div>
                        ))}
                         {isEditing && currentPhotoGallery.length < 4 && (
                            <Label htmlFor="gallery-upload" className="aspect-square flex flex-col items-center justify-center rounded-md border-2 border-dashed cursor-pointer hover:bg-muted/50 transition-colors">
                                <ImagePlus className="h-8 w-8 text-muted-foreground"/>
                                <span className="text-xs text-muted-foreground mt-2">Add Photo</span>
                                <Input id="gallery-upload" type="file" className="hidden" accept="image/*" onChange={(e) => handleFileSelect(e, handleGalleryCrop)} disabled={isSaving} />
                            </Label>
                        )}
                      </div>
                       {(!isEditing && currentPhotoGallery.length === 0) && (
                          <p className="text-muted-foreground text-center py-4">No photos in the gallery yet.</p>
                       )}
                    </CardContent>
                  </Card>

                  {/* Favorite Songs Section */}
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
                                          <TableHead></TableHead>
                                          <TableHead>Title</TableHead>
                                          <TableHead>Artist</TableHead>
                                      </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                      {favoriteSongs.map((song) => (
                                          <TableRow key={song.id} className="group">
                                              <TableCell>
                                                <Button size="icon" variant="ghost" onClick={() => player.playSongNow(song)} className="opacity-0 group-hover:opacity-100">
                                                  <Play className="h-4 w-4" />
                                                </Button>
                                              </TableCell>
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

                   {isEditing && (
                    <div className="flex justify-end gap-2 pt-4">
                      <Button variant="ghost" onClick={handleCancelEdit} disabled={isSaving}>Cancel</Button>
                      <Button onClick={handleSaveProfile} disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                        Save Profile
                      </Button>
                    </div>
                  )}
              </CardContent>
          </Card>
        </main>
      </div>

       <Dialog open={isCropperOpen} onOpenChange={setCropperOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crop Image</DialogTitle>
          </DialogHeader>
          {cropperImageSrc && (
            <ImageCropper 
              imageSrc={cropperImageSrc}
              onCropComplete={cropperCallback}
              onCancel={() => setCropperOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
