
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { authInstance } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authInstance) {
        toast({ variant: 'destructive', title: 'Authentication service not available.'});
        return;
    }
    setIsLoading(true);

    try {
      await signInWithEmailAndPassword(authInstance, email, password);
      toast({
        title: 'Login Successful',
        description: 'Welcome back!',
      });
      router.push('/');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error.message || 'Please check your credentials and try again.',
      });
    } finally {
        setIsLoading(false);
    }
  };
  
  const handlePasswordReset = async () => {
    if (!authInstance) {
        toast({ variant: 'destructive', title: 'Authentication service not available.'});
        return;
    }
    if (!email) {
      toast({
        variant: 'destructive',
        title: 'Email required',
        description: 'Please enter your email address to reset your password.',
      });
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(authInstance, email, {
          url: typeof window !== 'undefined' ? window.location.origin + '/login' : '',
      });
      toast({
        title: 'Password Reset Email Sent',
        description: 'Check your inbox for a link to reset your password.',
      });
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Error Sending Email',
            description: error.message || 'Could not send password reset email. Please try again.',
        });
    } finally {
        setIsLoading(false);
    }
  };

  return (
      <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
        <Header />
        <main className="flex-1 flex items-center justify-center p-4">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl">
                    <LogIn className="w-6 h-6" />
                    Login to HOFE Radio
                    </CardTitle>
                    <CardDescription>
                    Enter your email below to login to your account.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                        id="email"
                        type="email"
                        placeholder="m@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLoading}
                        required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        required
                        />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading || !authInstance}>
                        {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                         'Login'
                        )}
                    </Button>
                     <div className="text-center text-sm">
                        <button type="button" onClick={handlePasswordReset} className="underline underline-offset-4 hover:text-primary text-muted-foreground" disabled={isLoading || !authInstance}>
                            Forgot password?
                        </button>
                    </div>
                     <p className="px-8 text-center text-sm text-muted-foreground">
                        <Link
                            href="/signup"
                            className="underline underline-offset-4 hover:text-primary"
                        >
                            Don&apos;t have an account? Sign Up
                        </Link>
                    </p>
                    </form>
                </CardContent>
            </Card>
        </main>
    </div>
  );
}
