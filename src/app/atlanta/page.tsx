
"use client";

import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";
import { usePlayer } from "@/hooks/use-player";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin } from "lucide-react";


const WelcomeToAtlanta = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-6 h-6 text-primary" />
                    Welcome to Atlanta
                </CardTitle>
                <CardDescription>
                    The hottest sounds from the heart of the ATL.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">
                    This is the Atlanta station. More content and features specific to this city will be added soon!
                </p>
            </CardContent>
        </Card>
    )
}

export default function AtlantaPage() {
  const { setStationId } = usePlayer();

  useEffect(() => {
    setStationId('atlanta');
  }, [setStationId]);

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
      <Header />
      <main className="flex-1 p-4 md:p-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="md:col-span-2 flex flex-col gap-8">
            <LivePlayer />
          </div>
          <div className="md:col-span-1 flex flex-col gap-8">
            <LiveChat stationId="atlanta"/>
            <WelcomeToAtlanta />
          </div>
        </div>
      </main>
    </div>
  );
}
