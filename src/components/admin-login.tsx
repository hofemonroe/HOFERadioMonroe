
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, LogIn, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { signInWithEmailAndPassword, Auth } from 'firebase/auth';

interface AdminLoginProps {
  onLoginSuccess: () => void;
  auth: Auth | null;
}

export default function AdminLogin({ onLoginSuccess, auth }: AdminLoginProps) {
  const [email, setEmail] = useState('admin@hofe.radio');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
        toast({ variant: 'destructive', title: 'Auth service not available. Please try again later.'});
        return;
    }
    setIsLoading(true);

    try {
        if(email !== 'admin@hofe.radio') {
            throw new Error("Only the admin can login here.");
        }
      await signInWithEmailAndPassword(auth, email, password);
      onLoginSuccess();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error.message || 'Incorrect password. Please try again.',
      });
      setPassword('');
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="w-6 h-6" />
          Admin Access
        </CardTitle>
        <CardDescription>
          Please enter the admin password to access the dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
             <Input
              id="email"
              type="email"
              value={email}
              readOnly
              className="bg-muted"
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
                <>
                    <LogIn className="mr-2 h-4 w-4" />
                    Login
                </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
