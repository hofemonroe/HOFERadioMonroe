"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, Music, Loader2, AlertCircle, Sparkles } from "lucide-react";
import { tagLiveAudio } from "@/ai/flows/tag-live-audio";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "./ui/badge";

type Status = "idle" | "permission_pending" | "ready" | "recording" | "analyzing" | "success" | "error";

export default function AudioRecorder() {
  const [status, setStatus] = useState<Status>("idle");
  const [genre, setGenre] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();

  const getMicPermission = async () => {
    setStatus("permission_pending");
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setStatus("ready");
    } catch (err) {
      console.error("Microphone access denied:", err);
      setError("Microphone access denied. Please enable it in your browser settings.");
      setStatus("error");
    }
  };

  useEffect(() => {
    getMicPermission();
  }, []);

  const startRecording = async () => {
    if (status !== "ready" && status !== "success" && status !== "error") return;
    setStatus("recording");
    setError(null);
    setGenre(null);

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorderRef.current = new MediaRecorder(stream);
    audioChunksRef.current = [];

    mediaRecorderRef.current.ondataavailable = (event) => {
      audioChunksRef.current.push(event.data);
    };

    mediaRecorderRef.current.onstop = async () => {
      setStatus("analyzing");
      const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        try {
          const result = await tagLiveAudio({ audioDataUri: base64Audio });
          setGenre(result.genre);
          setStatus("success");
        } catch (e) {
          console.error("AI tagging failed:", e);
          const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
          setError(`Failed to analyze audio. ${errorMessage}`);
          setStatus("error");
          toast({
            variant: "destructive",
            title: "Analysis Failed",
            description: "Could not identify the music genre. Please try again.",
          });
        }
      };
       stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorderRef.current.start();
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && status === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const renderContent = () => {
    switch (status) {
      case "recording":
      case "analyzing":
        return (
          <div className="flex flex-col items-center justify-center text-center p-8 h-48">
            <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
            <p className="font-semibold">{status === "recording" ? "Recording..." : "Analyzing..."}</p>
            <p className="text-sm text-muted-foreground">Keep the microphone close to the audio source.</p>
          </div>
        );
      case "success":
        return (
          <div className="flex flex-col items-center justify-center text-center p-8 h-48">
            <Music className="w-12 h-12 text-green-500 mb-4" />
            <p className="text-sm text-muted-foreground">Identified Genre</p>
            <p className="text-3xl font-bold text-foreground">{genre}</p>
          </div>
        );
      case "error":
        return (
          <div className="flex flex-col items-center justify-center text-center p-8 h-48">
            <AlertCircle className="w-12 h-12 text-destructive mb-4" />
            <p className="text-sm font-semibold text-destructive">Error</p>
            <p className="text-sm text-muted-foreground max-w-xs">{error}</p>
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center text-center p-8 h-48">
            <Mic className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="font-semibold">Ready to Identify Music</p>
            <p className="text-sm text-muted-foreground max-w-xs">Click "Start Tagging" to begin analyzing the audio stream.</p>
          </div>
        );
    }
  };

  const getButtonText = () => {
    switch (status) {
      case "recording": return "Stop & Analyze";
      case "analyzing": return "Analyzing...";
      default: return "Start Tagging";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-primary" />
                    AI Music Tagger
                </CardTitle>
                <CardDescription>Discover the genre of the music playing right now.</CardDescription>
            </div>
            {status === 'success' && <Badge variant="secondary">Success</Badge>}
            {status === 'recording' && <Badge variant="destructive">Recording</Badge>}
        </div>
      </CardHeader>
      <CardContent>
        <div className="bg-card-foreground/5 rounded-lg border border-dashed">
            {renderContent()}
        </div>
        <Button
          className="w-full mt-4"
          onClick={status === "recording" ? stopRecording : startRecording}
          disabled={status === "permission_pending" || status === "analyzing" || (status === 'error' && !navigator.mediaDevices)}
        >
          {status === 'recording' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mic className="mr-2 h-4 w-4" />}
          {getButtonText()}
        </Button>
      </CardContent>
    </Card>
  );
}
