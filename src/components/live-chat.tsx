
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send } from "lucide-react";
import { useState, type FC, useEffect, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { Textarea } from "./ui/textarea";


type Message = {
  user: string;
  avatar: string;
  text: string;
  timestamp: Date;
  isBroadcaster?: boolean;
};

// This small component safely renders the timestamp only on the client, preventing hydration errors.
const FormattedTimestamp: FC<{ timestamp: Date }> = ({ timestamp }) => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return null; // Or a placeholder like <span className="text-xs text-muted-foreground">...</span>
    }

    return (
        <span className="text-xs text-muted-foreground">
            {format(timestamp, 'p')}
        </span>
    );
};


const chatRooms: Record<string, {name: string, messages: Message[]}> = {
    southside: { name: 'Southside Monroe', messages: [{ user: "User1", avatar: "https://picsum.photos/id/301/50/50", text: "Replying from the Southside!", timestamp: new Date(Date.now() - 5 * 60000) }] },
    eastside: { name: 'Eastside Monroe', messages: [{ user: "User2", avatar: "https://picsum.photos/id/302/50/50", text: "Eastside in the house.", timestamp: new Date(Date.now() - 4 * 60000) }] },
    westmonroe: { name: 'West Monroe', messages: [{ user: "User3", avatar: "https://picsum.photos/id/303/50/50", text: "Go Rebels!", timestamp: new Date(Date.now() - 3 * 60000) }] },
    northmonroe: { name: 'North Monroe', messages: [{ user: "User4", avatar: "https://picsum.photos/id/304/50/50", text: "Chilling in North Monroe.", timestamp: new Date(Date.now() - 2 * 60000) }] },
    parties: { name: 'Parties', messages: [{ user: "PartyGoer", avatar: "https://picsum.photos/id/313/50/50", text: "Where's the party at?", timestamp: new Date(Date.now() - 1 * 60000) }] },
    clubs: { name: 'Clubs', messages: [{ user: "Clubber", avatar: "https://picsum.photos/id/314/50/50", text: "In the club!", timestamp: new Date() }] },
    wossman: { name: 'Wossman', messages: [{ user: "User6", avatar: "https://picsum.photos/id/306/50/50", text: "Wildcat nation!", timestamp: new Date() }] },
    carroll: { name: 'Carroll', messages: [{ user: "User7", avatar: "https://picsum.photos/id/307/50/50", text: "Go Bulldogs!", timestamp: new Date() }] },
    westouachita: { name: 'West Ouachita', messages: [{ user: "User5", avatar: "https://picsum.photos/id/305/50/50", text: "Listening from West Ouachita.", timestamp: new Date() }] },
    richwood: { name: 'Richwood', messages: [{ user: "User8", avatar: "https://picsum.photos/id/308/50/50", text: "Rams in the chat.", timestamp: new Date() }] },
    neville: { name: 'Neville', messages: [{ user: "User9", avatar: "https://picsum.photos/id/309/50/50", text: "Tiger pride!", timestamp: new Date() }] },
    ouachita: { name: 'Ouachita', messages: [{ user: "User10", avatar: "https://picsum.photos/id/310/50/50", text: "Let's go Lions!", timestamp: new Date() }] },
    sterlington: { name: 'Sterlington', messages: [{ user: "User11", avatar: "https://picsum.photos/id/311/50/50", text: "Panther pride checking in!", timestamp: new Date() }] },
    ocs: { name: 'OCS', messages: [{ user: "EagleFan", avatar: "https://picsum.photos/id/312/50/50", text: "Go Eagles!", timestamp: new Date() }] },
    rayville: { name: 'Rayville', messages: [{ user: "HornetFan", avatar: "https://picsum.photos/id/315/50/50", text: "Go Hornets!", timestamp: new Date() }] },
    bastrop: { name: 'Bastrop', messages: [{ user: "RamFan", avatar: "https://picsum.photos/id/316/50/50", text: "Go Rams!", timestamp: new Date() }] },
};

const ChatRoom: FC<{ initialMessages: Message[] }> = ({ initialMessages }) => {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [newMessage, setNewMessage] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim() === "") return;

        const myMessage: Message = {
            user: "You",
            avatar: "https://picsum.photos/id/42/50/50",
            text: newMessage,
            timestamp: new Date(),
        };
        setMessages([...messages, myMessage]);
        setNewMessage("");
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'; // Reset height after sending
        }
    };
    
    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setNewMessage(e.target.value);
        // Auto-grow textarea
        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    }

    return (
        <div className="flex flex-col h-full gap-4">
            <ScrollArea className="flex-1 pr-4 -mr-4">
                <div className="space-y-4">
                    {messages.map((msg, index) => (
                    <div key={index} className="flex items-start gap-3">
                        <div className="relative">
                            <Avatar className="w-8 h-8">
                                <AvatarImage src={msg.avatar} data-ai-hint="profile picture"/>
                                <AvatarFallback>{msg.user.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-background"/>
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center gap-2">
                                <p className={`text-sm font-semibold ${msg.isBroadcaster ? 'text-primary' : 'text-foreground'}`}>
                                    {msg.user}
                                </p>
                                <FormattedTimestamp timestamp={msg.timestamp} />
                            </div>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{msg.text}</p>
                        </div>
                    </div>
                    ))}
                </div>
            </ScrollArea>
            <form onSubmit={handleSendMessage} className="flex items-start gap-2">
                 <Textarea
                    ref={textareaRef}
                    placeholder="Say something..."
                    value={newMessage}
                    onChange={handleInput}
                    rows={1}
                    className="flex-1 resize-y min-h-[40px] max-h-[150px] overflow-y-auto"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage(e);
                        }
                    }}
                />
                <Button type="submit" size="icon" className="self-end">
                    <Send className="w-4 h-4" />
                </Button>
            </form>
        </div>
    );
};


export default function LiveChat({ stationId }: { stationId: string }) {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-6 h-6" />
            Chat Rooms
        </CardTitle>
        <CardDescription>
            Which artist you like in the rotation?
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden">
        <Tabs defaultValue="southside" className="flex flex-col flex-1 h-full overflow-hidden">
            <TabsList className="flex flex-wrap h-auto justify-center">
                {Object.entries(chatRooms).map(([key, room]) => (
                    <TabsTrigger key={key} value={key} className="underline data-[state=active]:no-underline">{room.name}</TabsTrigger>
                ))}
            </TabsList>
            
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
