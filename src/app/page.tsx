import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Mic, Radio, Users } from "lucide-react";
import AudioRecorder from "@/components/audio-recorder";
import LiveChat from "@/components/live-chat";
import LivePlayer from "@/components/live-player";
import Header from "@/components/header";

const SubscriptionsPlaceholder = () => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-sm font-medium">Client Subscriptions</CardTitle>
      <Users className="w-4 h-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">$4,805</div>
      <p className="text-xs text-muted-foreground">+15% from last month</p>
    </CardContent>
  </Card>
);

const AdSalesPlaceholder = () => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-sm font-medium">Ad Space Sales</CardTitle>
      <DollarSign className="w-4 h-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">$12,234</div>
      <p className="text-xs text-muted-foreground">+8% from last month</p>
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
            <SubscriptionsPlaceholder />
            <AdSalesPlaceholder />
          </div>
        </div>
      </main>
    </div>
  );
}
