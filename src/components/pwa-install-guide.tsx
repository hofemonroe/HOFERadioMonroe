
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppWindow } from "lucide-react";

export default function PwaInstallGuide() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <AppWindow className="w-6 h-6" />
                    Get the App Experience
                </CardTitle>
                <CardDescription>
                    Watch this short video to learn how to add HOFE Radio to your home screen for easy access.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="aspect-video overflow-hidden rounded-lg border">
                    <iframe
                        src="https://www.youtube.com/embed/b-gSivA4-aQ"
                        title="How to install a PWA on Android and iOS"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="w-full h-full"
                    ></iframe>
                </div>
            </CardContent>
        </Card>
    );
}
