
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn, Loader2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { auth } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
        toast({ variant: 'destructive', title: 'Authentication service not available.'});
        return;
    }
     if (email !== 'admin@hofe.radio') {
      toast({
        variant: 'destructive',
        title: 'Access Denied',
        description: 'This login page is for administrators only.',
      });
      return;
    }
    
    setIsLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast({
        title: 'Admin Login Successful',
        description: 'Welcome back, administrator!',
      });
      router.push('/upload');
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
  
  return (
      <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
        <Header />
        <main className="flex-1 flex items-center justify-center p-4">
            <Card className="w-full max-w-sm border-primary/50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl">
                    <ShieldCheck className="w-6 h-6 text-primary" />
                    Admin Login
                    </CardTitle>
                    <CardDescription>
                    Please enter admin credentials to continue.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Admin Email</Label>
                        <Input
                        id="email"
                        type="email"
                        placeholder="admin@hofe.radio"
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
                    <Button type="submit" className="w-full" disabled={isLoading || !auth}>
                        {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                         'Login as Admin'
                        )}
                    </Button>
                    </form>
                </CardContent>
            </Card>
        </main>
    </div>
  );
}

    