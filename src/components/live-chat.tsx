"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send } from "lucide-react";
import { useState } from "react";

const initialMessages = [
  { user: "Alex", avatar: "https://picsum.photos/id/1011/50/50", text: "This track is fire! 🔥" },
  { user: "Mia", avatar: "https://picsum.photos/id/1027/50/50", text: "Loving the vibes tonight, great set!" },
  { user: "DJ Electron", isBroadcaster: true, avatar: "https://picsum.photos/id/1/50/50", text: "Glad you're enjoying it! More heat coming up." },
  { user: "Carlos", avatar: "https://picsum.photos/id/1005/50/50", text: "Can you give a shoutout to Miami?" },
  { user: "Sarah", avatar: "https://picsum.photos/id/1012/50/50", text: "This is the perfect late-night work soundtrack." },
];

type Message = {
  user: string;
  avatar: string;
  text: string;
  isBroadcaster?: boolean;
};

export default function LiveChat() {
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
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-6 h-6" />
            Live Chat
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden">
        <ScrollArea className="flex-1 pr-4 -mr-4">
          <div className="space-y-4">
            {messages.map((msg, index) => (
              <div key={index} className="flex items-start gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={msg.avatar} data-ai-hint="profile picture" />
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
      </CardContent>
    </Card>
  );
}
