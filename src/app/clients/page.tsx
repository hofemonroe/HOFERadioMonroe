
"use client";

import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Headphones, Mic, Star, Zap } from 'lucide-react';
import Link from 'next/link';

const studioTier = {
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
};

const nonStudioTier = {
    name: 'Single Track Submission',
    price: '$75',
    priceDescription: 'submission fee',
    icon: Headphones,
    features: [
        'One track professionally mixed & mastered for radio quality',
        'Your song submitted into our radio rotation',
        'Guaranteed radio play for one month',
        'Requires a $50/month renewal to stay in rotation after the first month',
    ],
    cta: 'Submit Your Track',
};

export default function ClientsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                <section className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Get Your Music Heard on HOFE Radio</h1>
                    <p className="mt-3 max-w-2xl mx-auto text-md text-muted-foreground">
                       Radio rotation is reserved for artists who record at HOFE Studios.
                       <br />
                       <span className="font-semibold">For non-studio artists</span>, tracks must be professionally mixed by our engineers before they can be submitted for rotation. Explore the packages below.
                    </p>
                    <Button asChild size="lg" className="mt-6">
                        <Link href="#packages">View Packages</Link>
                    </Button>
                </section>

                <section id="packages" className="container mx-auto py-12 md:py-20 px-4">
                    <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
                        
                        {/* Studio Artist Package */}
                        <Card className="flex flex-col border-primary shadow-primary/20 shadow-lg">
                            <CardHeader className="p-6">
                                <CardTitle className="text-xl flex items-center gap-2">
                                     <studioTier.icon className="w-5 h-5" />
                                    {studioTier.name}
                                </CardTitle>
                                <CardDescription>
                                    <span className="text-3xl font-bold">{studioTier.price}</span>
                                    <span className="text-sm text-muted-foreground">{studioTier.priceDescription}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-6 pt-0">
                                <ul className="space-y-3">
                                    {studioTier.features.map((feature) => (
                                        <li key={feature} className="flex items-start gap-3 text-sm">
                                            <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                            <span className="text-muted-foreground">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                            <CardFooter className="p-6">
                                <Button className="w-full" size="lg">{studioTier.cta}</Button>
                            </CardFooter>
                        </Card>

                        {/* Non-Studio Artist Package */}
                        <Card className="flex flex-col shadow-sm">
                            <CardHeader className="p-6">
                                <CardTitle className="text-xl flex items-center gap-2">
                                     <nonStudioTier.icon className="w-5 h-5" />
                                    {nonStudioTier.name}
                                </CardTitle>
                                <CardDescription>
                                    <span className="text-3xl font-bold">{nonStudioTier.price}</span>
                                    <span className="text-sm text-muted-foreground">{nonStudioTier.priceDescription}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-6 pt-0">
                                <ul className="space-y-3">
                                    {nonStudioTier.features.map((feature) => (
                                        <li key={feature} className="flex items-start gap-3 text-sm">
                                            <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                            <span className="text-muted-foreground">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                            <CardFooter className="p-6">
                                <Button className="w-full" variant="outline">{nonStudioTier.cta}</Button>
                            </CardFooter>
                        </Card>

                    </div>
                </section>

                 <section className="text-center py-12 md:py-20 px-4 border-t">
                    <h2 className="text-3xl font-bold">Ready to Get Started?</h2>
                    <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                       Whether you record with us or need your tracks mixed for airplay, we're here to help you get the audience you deserve.
                    </p>
                     <Button variant="secondary" size="lg" className="mt-8">
                        Contact Our Studio Team
                    </Button>
                </section>
            </main>
        </div>
    );
}
