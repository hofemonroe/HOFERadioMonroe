
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut, User, Auth } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => void;
  authInstance: Auth | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: () => {},
  authInstance: null,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  
  useEffect(() => {
    // auth is only available on the client, so we wait for it.
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      });
      return () => unsubscribe();
    } else {
      // If auth is not available (e.g. server-side), we stop loading
      // and assume no user is logged in.
      setLoading(false);
    }
  }, []);

  const signOut = async () => {
    if (auth) {
      try {
        await firebaseSignOut(auth);
        router.push('/');
      } catch (error) {
        console.error("Error signing out: ", error);
      }
    }
  };

  if (loading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="w-16 h-16 animate-spin" />
        </div>
    );
  }

  const value = { user, loading, signOut, authInstance: auth };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    if (!context.authInstance) {
        // This might happen temporarily during SSR or if Firebase fails to load.
        // Components should handle this possibility.
    }
    return context;
};
