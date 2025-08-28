
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send } from "lucide-react";
import { useState, type FC } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


type Message = {
  user: string;
  avatar: string;
  text: string;
  isBroadcaster?: boolean;
};

const chatRooms = {
    chill: {
        name: 'Chill Vibes',
        messages: [
            { user: "Luna", avatar: "https://picsum.photos/id/1011/50/50", text: "Perfect study beats right now." },
            { user: "Ravi", avatar: "https://picsum.photos/id/1027/50/50", text: "Yeah, super relaxed. Anyone know this track?" },
        ]
    },
    hiphop: {
        name: 'Hip-Hop Central',
        messages: [
            { user: "B-Boy", avatar: "https://picsum.photos/id/237/50/50", text: "This beat is sick! 🎤" },
            { user: "DJ Electron", isBroadcaster: true, avatar: "https://picsum.photos/id/1/50/50", text: "Old school classic coming up next!" },
            { user: "FlyGirl", avatar: "https://picsum.photos/id/239/50/50", text: "Yesss, can't wait." },
        ]
    },
    house: {
        name: 'House Party',
        messages: [
            { user: "Marco", avatar: "https://picsum.photos/id/1005/50/50", text: "Turn it up! 🕺💃" },
            { user: "Zoe", avatar: "https://picsum.photos/id/1012/50/50", text: "This is my weekend anthem!" },
        ]
    },
    requests: {
        name: 'Request Line',
        messages: [
            { user: "Carlos", avatar: "https://picsum.photos/id/1015/50/50", text: "Can you play something by Groove Theory?" },
            { user: "DJ Electron", isBroadcaster: true, avatar: "https://picsum.photos/id/1/50/50", text: "Good choice! I'll see if I can slot it in." },
        ]
    },
    parties: { name: 'Parties', messages: [{ user: "PartyGoer", avatar: "https://picsum.photos/id/401/50/50", text: "Any parties this weekend?" }] },
    clubs: { name: 'Clubs', messages: [{ user: "Clubber", avatar: "https://picsum.photos/id/402/50/50", text: "What's the move tonight?" }] },
    southside: { name: 'Southside Monroe', messages: [{ user: "User1", avatar: "https://picsum.photos/id/301/50/50", text: "Replying from the Southside!" }] },
    eastside: { name: 'Eastside Monroe', messages: [{ user: "User2", avatar: "https://picsum.photos/id/302/50/50", text: "Eastside in the house." }] },
    westmonroe: { name: 'West Monroe', messages: [{ user: "User3", avatar: "https://picsum.photos/id/303/50/50", text: "Go Rebels!" }] },
    northmonroe: { name: 'North Monroe', messages: [{ user: "User4", avatar: "https://picsum.photos/id/304/50/50", text: "Chilling in North Monroe." }] },
    westouachita: { name: 'West Ouachita', messages: [{ user: "User5", avatar: "https://picsum.photos/id/305/50/50", text: "Listening from West Ouachita." }] },
    wossman: { name: 'Wossman', messages: [{ user: "User6", avatar: "https://picsum.photos/id/306/50/50", text: "Wildcat nation!" }] },
    carroll: { name: 'Carroll', messages: [{ user: "User7", avatar: "https://picsum.photos/id/307/50/50", text: "Go Bulldogs!" }] },
    richwood: { name: 'Richwood', messages: [{ user: "User8", avatar: "https://picsum.photos/id/308/50/50", text: "Rams in the chat." }] },
    neville: { name: 'Neville', messages: [{ user: "User9", avatar: "https://picsum.photos/id/309/50/50", text: "Tiger pride!" }] },
    ouachita: { name: 'Ouachita', messages: [{ user: "User10", avatar: "https://picsum.photos/id/310/50/50", text: "Let's go Lions!" }] },
    sterlington: { name: 'Sterlington', messages: [{ user: "User11", avatar: "https://picsum.photos/id/311/50/50", text: "Panther pride checking in!" }] },
};

const ChatRoom: FC<{ initialMessages: Message[] }> = ({ initialMessages }) => {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [newMessage, setNewMessage] = useState("");

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim() === "") return;

        const myMessage: Message = {
            user: "You",
            avatar: "https://picsum.photos/id/42/50/50",
            text: newMessage,
        };
        setMessages([...messages, myMessage]);
        setNewMessage("");
    };

    return (
        <div className="flex flex-col h-full gap-4">
            <ScrollArea className="flex-1 pr-4 -mr-4">
                <div className="space-y-4">
                    {messages.map((msg, index) => (
                    <div key={index} className="flex items-start gap-3">
                        <Avatar className="w-8 h-8">
                            <AvatarImage src={msg.avatar} data-ai-hint="profile picture"/>
                            <AvatarFallback>{msg.user.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className={`text-sm font-semibold ${msg.isBroadcaster ? 'text-primary' : 'text-foreground'}`}>
                                {msg.user}
                            </p>
                            <p className="text-sm text-muted-foreground">{msg.text}</p>
                        </div>
                    </div>
                    ))}
                </div>
            </ScrollArea>
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input
                    placeholder="Say something..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                />
                <Button type="submit" size="icon">
                    <Send className="w-4 h-4" />
                </Button>
            </form>
        </div>
    );
};


export default function LiveChat() {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-6 h-6" />
            Live Chat
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden">
        <Tabs defaultValue="chill" className="flex flex-col flex-1 h-full overflow-hidden">
            <ScrollArea>
              <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 h-auto">
                  {Object.entries(chatRooms).map(([key, room]) => (
                      <TabsTrigger key={key} value={key}>{room.name}</TabsTrigger>
                  ))}
              </TabsList>
            </ScrollArea>
            
            {Object.entries(chatRooms).map(([key, room]) => (
              <TabsContent key={key} value={key} className="flex-1 overflow-hidden mt-4">
                  <ChatRoom initialMessages={room.messages} />
              </TabsContent>
            ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
