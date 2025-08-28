
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from '@/hooks/use-auth';
import { Inter } from 'next/font/google';
import { PlayerProvider } from '@/hooks/use-player';
import MiniPlayer from '@/components/mini-player';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

// No metadata here because this is a client component

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en" className="dark">
      <head>
          <title>HOFE Radio</title>
          <meta name="description" content="The future of radio." />
          <link rel="manifest" href="/manifest.json" />
          <meta name="theme-color" content="#000000" />
          <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <AuthProvider>
          <PlayerProvider>
            <div className="pb-24">
              {children}
            </div>
            <MiniPlayer />
            <Toaster />
          </PlayerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
