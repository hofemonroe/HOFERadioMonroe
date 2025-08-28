
"use client";

import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Mic, Music, Star } from 'lucide-react';
import Link from 'next/link';

const tiers = [
    {
        name: 'Single Track Spotlight',
        price: '$50',
        priceDescription: '/per track',
        features: [
            'Guaranteed radio play in rotation for one week',
            'Feedback from our programming director',
            'Social media shout-out',
            'Featured in our "New Music" playlist',
        ],
        cta: 'Submit a Track',
    },
    {
        name: 'EP Feature',
        price: '$150',
        priceDescription: '/per EP',
        features: [
            'Includes everything in the Single Track package',
            'Three tracks featured in heavy rotation',
            '15-minute on-air interview segment',
            'Artist profile on our website for one month',
        ],
        cta: 'Feature Your EP',
        featured: true,
    },
    {
        name: 'Artist Takeover',
        price: 'Contact Us',
        priceDescription: '',
        features: [
            'A dedicated two-hour show hosted by you',
            'Curate your own playlist and share your story',
            'Promotional campaign across all our channels',
            'Studio time and production assistance',
        ],
        cta: 'Plan Your Takeover',
    },
];

export default function ClientsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                <section className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Exclusive Promotion for HOFE Studio Artists</h1>
                    <p className="mt-3 max-w-xl mx-auto text-md text-muted-foreground">
                        Recorded your latest project at HOFE Radio Studios? As a valued studio artist, you get exclusive access to our radio promotion packages.
                    </p>
                    <Button asChild size="lg" className="mt-6">
                        <Link href="#packages">View Exclusive Packages</Link>
                    </Button>
                </section>

                <section id="packages" className="container mx-auto py-12 md:py-20 px-4">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl md:text-3xl font-bold">Our Artist Packages</h2>
                        <p className="text-muted-foreground mt-2">These promotional opportunities are available only to artists who record at HOFE Radio studios.</p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                        {tiers.map((tier) => (
                            <Card key={tier.name} className={`flex flex-col ${tier.featured ? 'border-primary shadow-primary/20 shadow-md' : 'shadow-sm'}`}>
                                <CardHeader className="p-4">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        {tier.name === 'Single Track Spotlight' && <Music />}
                                        {tier.name === 'EP Feature' && <Star />}
                                        {tier.name === 'Artist Takeover' && <Mic />}
                                        {tier.name}
                                    </CardTitle>
                                    <CardDescription>
                                        <span className="text-2xl font-bold">{tier.price}</span>
                                        {tier.priceDescription && <span className="text-xs text-muted-foreground">{tier.priceDescription}</span>}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 p-4 pt-0">
                                    <ul className="space-y-2">
                                        {tier.features.map((feature) => (
                                            <li key={feature} className="flex items-center gap-2 text-xs">
                                                <Check className="w-4 h-4 text-green-500" />
                                                <span className="text-muted-foreground">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                                <CardFooter className="p-4">
                                    <Button className="w-full" variant={tier.featured ? 'default' : 'outline'}>{tier.cta}</Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </section>

                 <section className="text-center py-12 md:py-20 px-4 border-t">
                    <h2 className="text-3xl font-bold">Ready to Record & Get Heard?</h2>
                    <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                        Don't have a project recorded with us yet? Let's get you in the studio to create your next hit.
                    </p>
                     <Button variant="secondary" size="lg" className="mt-8">
                        Contact Our Studio Team
                    </Button>
                </section>
            </main>
        </div>
    );
}
