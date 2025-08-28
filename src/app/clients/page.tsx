
"use client";

import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Headphones, ListMusic, Star, TrendingUp } from 'lucide-react';
import Link from 'next/link';

const tiers = [
    {
        name: 'Airwave Debut',
        price: '$75',
        priceDescription: '/per track',
        icon: Headphones,
        features: [
            'Guaranteed daily radio play for one week',
            'Song professionally introduced by a HOFE DJ',
            'Featured on our "Fresh Finds" official playlist',
            'Social media post announcing your track\'s debut',
        ],
        cta: 'Debut Your Track',
    },
    {
        name: 'Rotation Heavy',
        price: '$200',
        priceDescription: '/up to 3 tracks',
        icon: TrendingUp,
        features: [
            'Includes everything in the Airwave Debut package',
            'Two tracks featured in heavy rotation for a week',
            'Artist-recorded intro played before your songs',
            'Inclusion in our "Weekly Top 10" promotion',
        ],
        cta: 'Dominate the Airwaves',
        featured: true,
    },
    {
        name: 'Playlist Curator',
        price: 'Contact Us',
        priceDescription: '',
        icon: ListMusic,
        features: [
            'Curate a one-hour playlist of your songs & influences',
            'Your playlist broadcasted in a primetime slot',
            'On-air shoutouts promoting your curated hour',
            'Permanent feature on our website\'s "Curated By" section',
        ],
        cta: 'Curate a Playlist',
    },
];

export default function ClientsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                <section className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Get Your Music in Rotation</h1>
                    <p className="mt-3 max-w-2xl mx-auto text-md text-muted-foreground">
                        Our radio rotation is reserved for artists who record at HOFE Radio Studios. However, other artists can have their music professionally mixed by our studio team to be included.
                    </p>
                    <p className="mt-3 max-w-xl mx-auto text-sm font-semibold text-primary/80">
                         For non-studio artists, there is a $75 first-time fee for mixing and a $50 monthly renewal fee to stay in rotation.
                    </p>
                    <Button asChild size="lg" className="mt-6">
                        <Link href="#packages">View Promotion Packages</Link>
                    </Button>
                </section>

                <section id="packages" className="container mx-auto py-12 md:py-20 px-4">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl md:text-3xl font-bold">Studio Artist Packages</h2>
                        <p className="text-muted-foreground mt-2">These promotional opportunities are included for artists who record at HOFE Radio studios.</p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                        {tiers.map((tier) => (
                            <Card key={tier.name} className={`flex flex-col ${tier.featured ? 'border-primary shadow-primary/20 shadow-md' : 'shadow-sm'}`}>
                                <CardHeader className="p-4">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                         {tier.icon && <tier.icon className="w-5 h-5" />}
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
                        Let's get you in the studio to create your next hit, or contact us to get your existing tracks mixed for rotation.
                    </p>
                     <Button variant="secondary" size="lg" className="mt-8">
                        Contact Our Studio Team
                    </Button>
                </section>
            </main>
        </div>
    );
}
