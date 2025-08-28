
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
    }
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
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
                <TabsTrigger value="chill">{chatRooms.chill.name}</TabsTrigger>
                <TabsTrigger value="hiphop">{chatRooms.hiphop.name}</TabsTrigger>
                <TabsTrigger value="house">{chatRooms.house.name}</TabsTrigger>
                <TabsTrigger value="requests">{chatRooms.requests.name}</TabsTrigger>
            </TabsList>
            
            <TabsContent value="chill" className="flex-1 overflow-hidden mt-4">
                <ChatRoom initialMessages={chatRooms.chill.messages} />
            </TabsContent>
            <TabsContent value="hiphop" className="flex-1 overflow-hidden mt-4">
                <ChatRoom initialMessages={chatRooms.hiphop.messages} />
            </TabsContent>
            <TabsContent value="house" className="flex-1 overflow-hidden mt-4">
                <ChatRoom initialMessages={chatRooms.house.messages} />
            </TabsContent>
            <TabsContent value="requests" className="flex-1 overflow-hidden mt-4">
                <ChatRoom initialMessages={chatRooms.requests.messages} />
            </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}