
"use client";

import { useState, useEffect } from 'react';
import Header from '@/components/header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, Loader2, AlertTriangle, Megaphone, Star, Zap, Store } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { getEvents, type Event } from '@/services/event-service';
import { format } from 'date-fns';
import { LinkifiedText } from '@/components/linkified-text';


const adTiers = [
    {
        name: 'Community Shout-Out',
        price: '$25',
        priceDescription: '/per event',
        icon: Megaphone,
        features: [
            'Event listed on our page',
            'A single mention during the week of the event',
            'Included in our weekly "What\'s Happening" newsletter',
        ],
        cta: 'Purchase Slot',
        mailto: 'mailto:hoferadio@gmail.com?subject=Ad%20Slot%20Inquiry:%20Community%20Shout-Out'
    },
    {
        name: 'Small Business Spotlight',
        price: '$50',
        priceDescription: '/per week',
        icon: Store,
        features: [
            'Business name & link on our Community Partners section',
            'Multiple mentions throughout the week',
            'Logo feature in our newsletter',
        ],
        cta: 'Promote Your Business',
        mailto: 'mailto:hoferadio@gmail.com?subject=Ad%20Slot%20Inquiry:%20Small%20Business%20Spotlight'
    },
    {
        name: 'Featured Event',
        price: '$75',
        priceDescription: '/per event',
        icon: Star,
        features: [
            'Everything in the Community Shout-Out package',
            'Event pinned to the top of the events page',
            'Daily mentions the week of the event',
            'Social media post promoting your event',
        ],
        cta: 'Feature Your Event',
        featured: true,
        mailto: 'mailto:hoferadio@gmail.com?subject=Ad%20Slot%20Inquiry:%20Featured%20Event'
    },
    {
        name: 'Homepage Takeover',
        price: '$250',
        priceDescription: '/per week',
        icon: Zap,
        features: [
            'Everything in the Featured Event package',
            'Your event featured on our homepage',
            'Custom promotional campaign creation',
            'Live feature from your event (optional add-on)',
        ],
        cta: 'Contact Us',
        mailto: 'mailto:hoferadio@gmail.com?subject=Ad%20Slot%20Inquiry:%20Homepage%20Takeover'
    },
];



function EventList() {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

     useEffect(() => {
        const fetchEvents = async () => {
            try {
                setLoading(true);
                const fetchedEvents = await getEvents();
                
                const desiredOrder = ['wossman', 'carroll'];

                fetchedEvents.sort((a, b) => {
                    const aTitle = a.title.toLowerCase();
                    const bTitle = b.title.toLowerCase();
                    
                    const aIndex = desiredOrder.findIndex(keyword => aTitle.includes(keyword));
                    const bIndex = desiredOrder.findIndex(keyword => bTitle.includes(keyword));

                    if (aIndex !== -1 && bIndex !== -1) {
                        if (aIndex !== bIndex) return aIndex - bIndex; // Both are in the desired order
                    }
                    if (aIndex !== -1) return -1; // a is in order, b is not
                    if (bIndex !== -1) return 1;  // b is in order, a is not
                    
                    // If neither are in the desired order, sort by date
                    return a.date.toMillis() - b.date.toMillis();
                });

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
                        className="w-full h-48 object-contain" 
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
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            <LinkifiedText text={event.description} />
                        </p>
                    </CardContent>
                    <CardFooter>
                         <Button className="w-full" variant="outline" disabled>Ticketing Coming Soon</Button>
                    </CardFooter>
                </Card>
            ))}
        </div>
    );
}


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
                    <EventList />
                </section>
                
                
                <section id="packages" className="container mx-auto py-12 md:py-20 px-4 border-t">
                    <div className="text-center mb-10">
                        <h2 className="text-3xl font-bold">Advertise With Us</h2>
                        <p className="text-muted-foreground mt-2 max-w-xl mx-auto">Promote your event or business to the entire HOFE Radio community with our exclusive ad packages.</p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        {adTiers.map((tier) => (
                            <Card key={tier.name} className={`flex flex-col ${tier.featured ? 'border-primary shadow-primary/20 shadow-md' : 'shadow-sm'}`}>
                                <CardHeader>
                                    <CardTitle className="text-xl flex items-center gap-2">
                                        <tier.icon className="w-6 h-6" />
                                        {tier.name}
                                    </CardTitle>
                                    <CardDescription>
                                        <span className="text-2xl font-semibold">{tier.price}</span>
                                        {tier.priceDescription && <span className="text-xs text-muted-foreground">{tier.priceDescription}</span>}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1">
                                    <ul className="space-y-3">
                                        {tier.features.map((feature) => (
                                            <li key={feature} className="flex items-start gap-3 text-sm">
                                                <Zap className="w-4 h-4 mt-1 text-primary flex-shrink-0" />
                                                <span className="text-muted-foreground">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                                <CardFooter>
                                     <Link href={tier.mailto} className="w-full">
                                        <Button className="w-full" size="lg" variant={tier.featured ? 'default' : 'outline'}>{tier.cta}</Button>
                                    </Link>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </section>
                
            </main>
        </div>
    );
}

