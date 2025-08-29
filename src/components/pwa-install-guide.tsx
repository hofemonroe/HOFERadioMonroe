
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppWindow } from "lucide-react";

export default function PwaInstallGuide() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <AppWindow className="w-6 h-6" />
                    add HOFE Radio App to home screen for Easy Access
                </CardTitle>
                <CardDescription>
                    Watch this short video to learn how to add the HOFE Radio App to your home screen.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="aspect-video overflow-hidden rounded-lg border">
                    <iframe
                        src="https://www.youtube.com/embed/VU-N2UbVqzc"
                        title="How to Install a PWA on your phone"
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
