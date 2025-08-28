
"use client";

import Header from '@/components/header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const events = [
    {
        title: 'Southside Monroe Community Block Party',
        date: 'Saturday, September 14, 2024',
        time: '2:00 PM - 8:00 PM',
        location: 'Monroe Community Park',
        description: 'Join us for a day of music, food, and fun for the whole family! Featuring live performances and a set from HOFE Radio DJs.',
        imageUrl: 'https://picsum.photos/seed/party/600/400',
        imageHint: 'community festival',
        link: '#',
    },
    {
        title: 'Neville High School Homecoming Tailgate',
        date: 'Friday, October 11, 2024',
        time: '4:00 PM - 7:00 PM',
        location: 'Neville High School Parking Lot',
        description: 'Get ready for the big game! HOFE Radio will be broadcasting live with giveaways and the hottest tracks.',
        imageUrl: 'https://picsum.photos/seed/football/600/400',
        imageHint: 'football tailgate',
        link: '#',
    },
    {
        title: 'Live DJ Set at Club Vibe',
        date: 'Saturday, September 21, 2024',
        time: '10:00 PM - 2:00 AM',
        location: 'Club Vibe, Downtown',
        description: 'Experience the best in hip-hop and house music with a special guest DJ set. 21+ event.',
        imageUrl: 'https://picsum.photos/seed/dj/600/400',
        imageHint: 'dj music',
        link: '#',
    },
     {
        title: 'Ouachita Parish Fair',
        date: 'Wednesday, October 2, 2024',
        time: 'All Day',
        location: 'West Monroe Fairgrounds',
        description: 'Rides, games, food, and live entertainment. Fun for all ages! Look for the HOFE Radio tent near the main stage.',
        imageUrl: 'https://picsum.photos/seed/fair/600/400',
        imageHint: 'carnival ride',
        link: '#',
    },
];

export default function EventsPage() {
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
                    <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        {events.map((event) => (
                            <Card key={event.title} className="overflow-hidden flex flex-col">
                                <Image 
                                    src={event.imageUrl} 
                                    alt={event.title}
                                    data-ai-hint={event.imageHint}
                                    width={600} 
                                    height={400} 
                                    className="w-full h-48 object-cover" 
                                />
                                <CardHeader>
                                    <CardTitle>{event.title}</CardTitle>
                                    <CardDescription className="pt-2 space-y-2">
                                        <div className="flex items-center gap-2 text-sm">
                                            <Calendar className="w-4 h-4" />
                                            <span>{event.date}</span>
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
                                    <Button asChild className="w-full">
                                        <Link href={event.link}>More Info</Link>
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}
