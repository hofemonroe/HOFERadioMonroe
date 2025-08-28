
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Medal, Radio, Star } from "lucide-react";
import AudioRecorder from "@/components/audio-recorder";
import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";
import Image from "next/image";

const AthleteOfTheWeek = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Award className="w-6 h-6 text-primary"/>
            Athlete of the Week
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center text-center">
        <Image
            src="https://picsum.photos/seed/athlete/300/300"
            alt="Jamarcus Washington, Athlete of the Week"
            data-ai-hint="football player portrait"
            width={120}
            height={120}
            className="rounded-full border-4 border-primary/50 aspect-square object-cover mb-4"
        />
        <h3 className="text-xl font-bold">Jamarcus Washington</h3>
        <p className="text-md text-primary font-semibold">Neville High School</p>
        <p className="text-sm text-muted-foreground mt-2">
            QB | 18/25, 280 YDS, 3 TDs, 1 RUSH TD
        </p>
      </CardContent>
    </Card>
);


export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background font-sans antialiased">
      <Header />
      <main className="flex-1 p-4 md:p-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="md:col-span-2 flex flex-col gap-8">
            <LivePlayer />
            <AudioRecorder />
          </div>
          <div className="md:col-span-1 flex flex-col gap-8">
            <LiveChat />
            <AthleteOfTheWeek />
          </div>
        </div>
      </main>
    </div>
  );
}
