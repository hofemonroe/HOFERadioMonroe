
"use client";

import { useState, ChangeEvent }from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, UserCircle, UploadCloud } from 'lucide-react';
import Header from '@/components/header';
import { Logo } from '@/components/logo';
import { sendWelcomeEmail } from '@/ai/flows/send-welcome-email';
import { updateUserProfile } from '@/services/user-service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ImageCropper } from '@/components/image-cropper';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isCropperOpen, setCropperOpen] = useState(false);
  const [cropperImageSrc, setCropperImageSrc] = useState<string | null>(null);

  const { auth } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleAvatarFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if(e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        setCropperImageSrc(reader.result as string);
        setCropperOpen(true);
      };
      reader.readAsDataURL(file);
    }
  }

  const handleCropComplete = (croppedFile: File) => {
    setAvatarFile(croppedFile);
    setAvatarPreview(URL.createObjectURL(croppedFile));
    setCropperOpen(false);
  };
  
  const handleCropCancel = () => {
    setCropperOpen(false);
    setCropperImageSrc(null);
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!displayName) {
        toast({ variant: 'destructive', title: 'Display Name Required', description: 'Please enter your display name.' });
        return;
    }
    if (!avatarFile) {
        toast({ variant: 'destructive', title: 'Avatar Required', description: 'Please upload a profile picture.' });
        return;
    }

    setIsLoading(true);
    if (!auth) {
        toast({ variant: 'destructive', title: 'Error', description: 'Authentication service is not available.' });
        setIsLoading(false);
        return;
    }

    try {
      // 1. Create the user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // 2. Upload avatar and update profile
      await updateUserProfile(userCredential.user, {
        displayName: displayName,
        photoFile: avatarFile,
      });

      // 3. Send welcome email
      await sendWelcomeEmail({ userEmail: email });

      router.push('/');
      toast({
        title: 'Welcome!',
        description: 'Your account has been created successfully.',
      });
    } catch (error) {
      console.error(error);
      const firebaseError = error as { code?: string };
      let errorMessage = 'An unexpected error occurred.';
      if (firebaseError.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please log in.';
      } else if (firebaseError.code === 'auth/weak-password') {
        errorMessage = 'The password is too weak. Please use at least 6 characters.';
      } else if (firebaseError.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.';
      }
      toast({
        variant: 'destructive',
        title: 'Sign Up Failed',
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <Logo className="justify-center mb-4" />
            <CardTitle>Create an Account</CardTitle>
            <CardDescription>Join HOFE Radio to save your favorite tracks.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="flex flex-col items-center space-y-2">
                 <Label htmlFor="avatar-upload" className="cursor-pointer">
                    <div className="relative group">
                        <Avatar className="h-24 w-24">
                            <AvatarImage src={avatarPreview || undefined} alt="Avatar Preview" />
                            <AvatarFallback>
                                <UserCircle className="h-16 w-16" />
                            </AvatarFallback>
                        </Avatar>
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <UploadCloud className="w-8 h-8 text-white" />
                        </div>
                    </div>
                 </Label>
                 <Input id="avatar-upload" type="file" className="hidden" accept="image/*" onChange={handleAvatarFileSelect} disabled={isLoading} />
                 <Label>Upload Avatar</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  type="text"
                  placeholder="Your Name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign Up
              </Button>
            </form>
            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link href="/login" className="underline">
                Log in
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>

       <Dialog open={isCropperOpen} onOpenChange={setCropperOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crop Your Avatar</DialogTitle>
          </DialogHeader>
          {cropperImageSrc && (
            <ImageCropper 
              imageSrc={cropperImageSrc}
              onCropComplete={handleCropComplete}
              onCancel={handleCropCancel}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
