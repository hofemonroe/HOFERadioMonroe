
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Medal, Radio, Star } from "lucide-react";
import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";
import Image from "next/image";

const AthleteOfTheWeek = () => (
    <Card className="relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 mt-6">
            <div className="transform rotate-45 bg-primary/90 text-center text-primary-foreground font-semibold py-1 px-16 text-xs uppercase tracking-wider">
                Athlete of the Week
            </div>
        </div>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Award className="w-6 h-6 text-primary"/>
            Highlight
        </CardTitle>
      </CardHeader>
      <CardContent className="grid md:grid-cols-2 gap-4 items-center">
        <Image
            src="https://picsum.photos/seed/athlete/300/300"
            alt="Jamarcus Washington, Athlete of the Week"
            data-ai-hint="football player portrait"
            width={300}
            height={300}
            className="rounded-lg border-2 border-primary/50 aspect-square object-cover object-top shadow-lg w-full"
        />
        <div className="flex flex-col text-left">
            <h3 className="text-2xl font-bold">Jamarcus Washington</h3>
            <p className="text-lg text-primary font-semibold">Neville High School</p>
            <div className="mt-4 w-full bg-gradient-to-r from-background via-muted/50 to-background p-3 rounded-lg border">
                <p className="text-md text-foreground font-medium">
                    QB | 18/25, 280 YDS, 3 TDs, 1 RUSH TD
                </p>
            </div>
        </div>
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
