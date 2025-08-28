
"use client";

import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Headphones, ListMusic, Star, TrendingUp, Mic, Zap } from 'lucide-react';
import Link from 'next/link';

const studioTiers = [
    {
        name: 'Studio Artist Rotation',
        price: '$100',
        priceDescription: '/month',
        icon: Mic,
        features: [
            'For artists who record at HOFE Radio Studios',
            'Submit up to 3 tracks for radio play',
            'Guaranteed daily rotation for all submitted tracks',
            'Monthly renewal required to stay in rotation',
        ],
        cta: 'Get in Rotation',
        featured: true,
    },
];

const nonStudioTiers = [
     {
        name: 'Single Track Submission',
        price: '$75',
        priceDescription: 'submission fee',
        icon: Headphones,
        features: [
            'One track professionally mixed & mastered',
            'Your song submitted into our radio rotation',
            'Guaranteed radio play for one month',
            'Requires a $50/month renewal to stay in rotation after the first month',
        ],
        cta: 'Submit Your Track',
    },
    {
        name: 'Pro Mix & Master',
        price: '$50',
        priceDescription: '/per track',
        icon: Zap,
        features: [
            'For artists who need tracks mixed for radio quality',
            'Our studio engineers will professionally mix your song',
            'Does not include submission to radio rotation',
            'Perfect for getting your music ready for promotion',
        ],
        cta: 'Get Your Song Mixed',
    },
];

export default function ClientsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                <section className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Get Your Music Heard on HOFE Radio</h1>
                    <p className="mt-3 max-w-2xl mx-auto text-md text-muted-foreground">
                       Radio rotation is reserved for artists who record at HOFE Studios or have their music professionally mixed by our team. Explore the packages below to get started.
                    </p>
                    <Button asChild size="lg" className="mt-6">
                        <Link href="#packages">View Packages</Link>
                    </Button>
                </section>

                <section id="packages" className="container mx-auto py-12 md:py-20 px-4">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl md:text-3xl font-bold">For Artists Recording at HOFE Studios</h2>
                        <p className="text-muted-foreground mt-2">The best value for our studio members.</p>
                    </div>
                    <div className="flex justify-center">
                        {studioTiers.map((tier) => (
                            <Card key={tier.name} className="max-w-sm flex flex-col border-primary shadow-primary/20 shadow-lg">
                                <CardHeader className="p-6">
                                    <CardTitle className="text-xl flex items-center gap-2">
                                         {tier.icon && <tier.icon className="w-5 h-5" />}
                                        {tier.name}
                                    </CardTitle>
                                    <CardDescription>
                                        <span className="text-3xl font-bold">{tier.price}</span>
                                        {tier.priceDescription && <span className="text-sm text-muted-foreground">{tier.priceDescription}</span>}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 p-6 pt-0">
                                    <ul className="space-y-3">
                                        {tier.features.map((feature) => (
                                            <li key={feature} className="flex items-start gap-3 text-sm">
                                                <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                                <span className="text-muted-foreground">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                                <CardFooter className="p-6">
                                    <Button className="w-full" size="lg" variant={tier.featured ? 'default' : 'outline'}>{tier.cta}</Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>

                    <div className="text-center mt-20 mb-10">
                        <h2 className="text-2xl md:text-3xl font-bold">For Non-Studio Artists</h2>
                         <p className="text-muted-foreground mt-2">Get your tracks professionally mixed and ready for the airwaves.</p>
                    </div>
                     <div className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto">
                        {nonStudioTiers.map((tier) => (
                            <Card key={tier.name} className="flex flex-col shadow-sm">
                                <CardHeader className="p-6">
                                    <CardTitle className="text-xl flex items-center gap-2">
                                         {tier.icon && <tier.icon className="w-5 h-5" />}
                                        {tier.name}
                                    </CardTitle>
                                     <CardDescription>
                                        <span className="text-3xl font-bold">{tier.price}</span>
                                        {tier.priceDescription && <span className="text-sm text-muted-foreground">{tier.priceDescription}</span>}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 p-6 pt-0">
                                    <ul className="space-y-3">
                                        {tier.features.map((feature) => (
                                            <li key={feature} className="flex items-start gap-3 text-sm">
                                                <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                                <span className="text-muted-foreground">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                                <CardFooter className="p-6">
                                    <Button className="w-full" variant="outline">{tier.cta}</Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </section>

                 <section className="text-center py-12 md:py-20 px-4 border-t">
                    <h2 className="text-3xl font-bold">Ready to Get Started?</h2>
                    <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                       Whether you record with us or need your tracks mixed, we're here to help you get the airplay you deserve.
                    </p>
                     <Button variant="secondary" size="lg" className="mt-8">
                        Contact Our Studio Team
                    </Button>
                </section>
            </main>
        </div>
    );
}
