
"use client";

import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check } from 'lucide-react';
import Link from 'next/link';

const tiers = [
    {
        name: 'Basic Ad Slot',
        price: '$150',
        priceDescription: '/month',
        features: [
            '30-second ad spot',
            '5 plays per day',
            'Reach our core listener base',
            'Monthly performance report',
        ],
        cta: 'Choose Basic',
    },
    {
        name: 'Premium Sponsorship',
        price: '$500',
        priceDescription: '/month',
        features: [
            '60-second ad spot or show sponsorship mention',
            '15 plays per day',
            'Targeted audience segments',
            'Real-time analytics dashboard',
            'Featured on our website',
        ],
        cta: 'Go Premium',
        featured: true,
    },
    {
        name: 'Enterprise Partnership',
        price: 'Custom',
        priceDescription: '',
        features: [
            'Custom campaign creation',
            'Dedicated account manager',
            'API Integration options',
            'On-air interviews and features',
        ],
        cta: 'Contact Sales',
    },
];

export default function ClientsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                <section className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Grow Your Brand with HOFE Radio</h1>
                    <p className="mt-3 max-w-xl mx-auto text-md text-muted-foreground">
                        Connect with thousands of engaged listeners. We offer powerful advertising solutions for businesses of all sizes.
                    </p>
                    <Button asChild size="lg" className="mt-6">
                        <Link href="#pricing">View Packages</Link>
                    </Button>
                </section>

                <section id="pricing" className="container mx-auto py-12 md:py-20 px-4">
                    <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">Our Packages</h2>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                        {tiers.map((tier) => (
                            <Card key={tier.name} className={`flex flex-col ${tier.featured ? 'border-primary shadow-primary/20 shadow-md' : 'shadow-sm'}`}>
                                <CardHeader className="p-4">
                                    <CardTitle className="text-lg">{tier.name}</CardTitle>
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
                    <h2 className="text-3xl font-bold">Ready to Get Started?</h2>
                    <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                        Have questions about a custom package? Our sales team is here to help you build the perfect campaign.
                    </p>
                     <Button variant="secondary" size="lg" className="mt-8">
                        Contact Our Team
                    </Button>
                </section>
            </main>
        </div>
    );
}

    