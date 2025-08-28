
"use client";

import { useState, useEffect } from 'react';
import Header from '@/components/header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, Loader2, AlertTriangle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { getEvents, type Event } from '@/services/event-service';
import { format } from 'date-fns';

export default function EventsPage() {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                setLoading(true);
                const fetchedEvents = await getEvents();
                // Sort by date, upcoming first
                fetchedEvents.sort((a, b) => a.date.toMillis() - b.date.toMillis());
                setEvents(fetchedEvents);
            } catch (err) {
                console.error("Failed to fetch events:", err);
                setError("Could not load events. Please try again later.");
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    const renderContent = () => {
        if (loading) {
            return (
                <div className="flex justify-center items-center py-20">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            );
        }

        if (error) {
            return (
                 <div className="flex flex-col items-center justify-center py-20 text-destructive">
                    <AlertTriangle className="w-12 h-12 mb-4" />
                    <p className="text-lg">{error}</p>
                </div>
            );
        }

        if (events.length === 0) {
            return (
                <div className="text-center py-20">
                    <h2 className="text-2xl font-semibold">No Upcoming Events</h2>
                    <p className="text-muted-foreground mt-2">Check back soon for new announcements!</p>
                </div>
            );
        }

        return (
            <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
                {events.map((event) => (
                    <Card key={event.id} className="overflow-hidden flex flex-col">
                        <Image 
                            src={event.imageUrl} 
                            alt={event.title}
                            width={600} 
                            height={400} 
                            className="w-full h-48 object-cover" 
                        />
                        <CardHeader>
                            <CardTitle>{event.title}</CardTitle>
                            <CardDescription className="pt-2 space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                    <Calendar className="w-4 h-4" />
                                    <span>{format(event.date.toDate(), 'EEEE, MMMM d, yyyy')}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <Clock className="w-4 h-4" />
                                    <span>{event.time}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <MapPin className="w-4 h-4" />
                                    <span>{event.location}</span>
                                </div>
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                            <p className="text-sm text-muted-foreground">{event.description}</p>
                        </CardContent>
                        <CardFooter>
                             <Button asChild className="w-full" variant="outline">
                                <Link href="#">Get Tickets</Link>
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    }


    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                <section className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Upcoming Events</h1>
                    <p className="mt-3 max-w-xl mx-auto text-md text-muted-foreground">
                        Stay connected with what's happening in our community. Here's where HOFE Radio will be.
                    </p>
                </section>

                <section className="container mx-auto py-12 md:py-20 px-4">
                    {renderContent()}
                </section>
            </main>
        </div>
    );
}

