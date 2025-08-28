
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { sendArtistNotification } from '@/ai/flows/send-artist-notification-flow';


const ADMIN_EMAIL = "admin@hofe.radio";

export default function AdminNotificationsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [isSending, setIsSending] = useState(false);
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [recipients, setRecipients] = useState('');

     useEffect(() => {
        if (!authLoading) {
            if (!user || user.email !== ADMIN_EMAIL) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            }
        }
    }, [user, authLoading, router, toast]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSending(true);

        const recipientList = recipients.split(',').map(email => email.trim()).filter(Boolean);
        if (recipientList.length === 0) {
            toast({ variant: 'destructive', title: 'No Recipients', description: 'Please enter at least one recipient email.'});
            setIsSending(false);
            return;
        }

        try {
            await sendArtistNotification({
                subject,
                body,
                recipients: recipientList
            });
            toast({ title: 'Success', description: 'Notification has been sent.' });
            setSubject('');
            setBody('');
            setRecipients('');
        } catch (error) {
            console.error('Failed to send notification:', error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not send the notification.' });
        } finally {
            setIsSending(false);
        }
    };
    
    if (authLoading || !user) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1 container mx-auto p-4 md:p-8">
                <Card className="max-w-2xl mx-auto">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-2xl">
                            <Send className="w-6 h-6" />
                            Send Artist Notification
                        </CardTitle>
                        <CardDescription>Compose and send an email to artists about song rotation or other news.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="recipients">Recipients</Label>
                                <Textarea
                                    id="recipients"
                                    value={recipients}
                                    onChange={(e) => setRecipients(e.target.value)}
                                    placeholder="Enter artist emails, separated by commas"
                                    className="min-h-[80px]"
                                    disabled={isSending}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="subject">Subject</Label>
                                <Input
                                    id="subject"
                                    value={subject}
                                    onChange={(e) => setSubject(e.target.value)}
                                    placeholder="e.g., HOFE Radio Rotation Update"
                                    required
                                    disabled={isSending}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="body">Email Body</Label>
                                <Textarea
                                    id="body"
                                    value={body}
                                    onChange={(e) => setBody(e.target.value)}
                                    placeholder="Write your message to the artists here..."
                                    className="min-h-[200px]"
                                    disabled={isSending}
                                    required
                                />
                            </div>

                            <Button type="submit" disabled={isSending} className="w-full" size="lg">
                                {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                                Send Notification
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

    