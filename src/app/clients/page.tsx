
"use client";

import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Headphones, Mic, Music } from 'lucide-react';
import Link from 'next/link';

const threeSongTier = {
    name: 'Multi-Track Rotation',
    price: '$100',
    priceDescription: 'first month',
    renewal: '$50/month renewal',
    icon: Music,
    features: [
        'Submit up to 3 of your tracks',
        'Guaranteed daily rotation for all submitted songs',
        'Maximum exposure for your music',
        'Monthly renewal required to stay in rotation',
    ],
    cta: 'Get Started',
    featured: true,
};

const singleSongTier = {
    name: 'Single Track Focus',
    price: '$50',
    priceDescription: 'first month',
    renewal: '$25/month renewal',
    icon: Mic,
    features: [
        'Submit 1 of your feature tracks',
        'Guaranteed daily rotation for your song',
        'Perfect for promoting a new single',
        'Monthly renewal required to stay in rotation',
    ],
    cta: 'Submit Your Track',
};

const nonStudioMultiTrack = {
    name: 'Multi-Track Submission',
    price: '$200',
    priceDescription: 'submission & mixing fee',
    renewal: '$100/month renewal',
    icon: Headphones,
     features: [
        'Submit up to 3 tracks to be mixed to match our sound quality',
        'Your songs submitted into our radio rotation',
        'Guaranteed radio play for one month',
        'Requires renewal to stay in rotation',
    ],
    cta: 'Contact Our Engineers',
};

const nonStudioSingleTrack = {
    name: 'Single Track Submission',
    price: '$100',
    priceDescription: 'submission & mixing fee',
    renewal: '$65/month renewal',
    icon: Headphones,
    features: [
        'One track mixed to match our sound quality',
        'Your song submitted into our radio rotation',
        'Guaranteed radio play for one month',
        'Requires renewal to stay in rotation after the first month',
    ],
    cta: 'Contact Our Engineers',
};

const mailtoLink = "mailto:hoferadio@gmail.com?subject=Music%20Submission%20for%20Mixing&body=Please%20provide%20links%20to%20your%20track(s)%20below%20(e.g.,%20Dropbox,%20Google%20Drive).%20We%20will%20reply%20with%20payment%20instructions.%0A%0AFile%20Links%3A%0A1.";

export default function ClientsPage() {
    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1">
                {/* Studio Artists Section */}
                <section id="studio-artists" className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                    <h1 className="text-3xl md:text-4xl font-bold text-primary">Studio Artist Packages</h1>
                    <p className="mt-3 max-w-2xl mx-auto text-md text-muted-foreground">
                       These packages are exclusively for artists who record their music at HOFE Radio Studios.
                       Choose the rotation plan that best fits your promotional needs.
                    </p>
                </section>

                <section className="container mx-auto py-12 md:py-20 px-4">
                    <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
                        
                        {/* 3 Song Package */}
                        <Card className="flex flex-col border-primary shadow-primary/20 shadow-lg">
                            <CardHeader className="p-6">
                                <CardTitle className="text-xl flex items-center gap-2">
                                     <threeSongTier.icon className="w-5 h-5" />
                                    {threeSongTier.name}
                                </CardTitle>
                                <CardDescription>
                                    <span className="text-3xl font-bold">{threeSongTier.price}</span>
                                    <span className="text-sm text-muted-foreground"> {threeSongTier.priceDescription}</span>
                                    <br/>
                                     <span className="font-semibold">{threeSongTier.renewal}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-6 pt-0">
                                <ul className="space-y-3">
                                    {threeSongTier.features.map((feature) => (
                                        <li key={feature} className="flex items-start gap-3 text-sm">
                                            <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                            <span className="text-muted-foreground">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                            <CardFooter className="p-6">
                                <Button className="w-full" size="lg">{threeSongTier.cta}</Button>
                            </CardFooter>
                        </Card>

                        {/* 1 Song Package */}
                        <Card className="flex flex-col shadow-sm">
                            <CardHeader className="p-6">
                                <CardTitle className="text-xl flex items-center gap-2">
                                     <singleSongTier.icon className="w-5 h-5" />
                                    {singleSongTier.name}
                                </CardTitle>
                                <CardDescription>
                                    <span className="text-3xl font-bold">{singleSongTier.price}</span>
                                    <span className="text-sm text-muted-foreground"> {singleSongTier.priceDescription}</span>
                                    <br/>
                                     <span className="font-semibold">{singleSongTier.renewal}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-6 pt-0">
                                <ul className="space-y-3">
                                    {singleSongTier.features.map((feature) => (
                                        <li key={feature} className="flex items-start gap-3 text-sm">
                                            <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                            <span className="text-muted-foreground">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                            <CardFooter className="p-6">
                                <Button className="w-full" variant="outline">{singleSongTier.cta}</Button>
                            </CardFooter>
                        </Card>
                    </div>
                </section>
                
                {/* Non-Studio Artist Section */}
                <section id="non-studio-artists" className="text-center py-12 md:py-20 px-4 border-t">
                    <h2 className="text-3xl font-bold">Non-Studio Artist</h2>
                    <p className="mt-4 max-w-2xl mx-auto text-muted-foreground">
                        To ensure broadcast quality, all tracks submitted for rotation must be mixed to match our sound quality by our studio engineers. 
                        This is a required first step before your music can be considered for airplay.
                    </p>
                     <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto mt-8">
                        {/* 3 Song Non-Studio Package */}
                        <Card className="flex flex-col border-primary shadow-primary/20 shadow-lg">
                            <CardHeader className="p-6">
                                <CardTitle className="text-xl flex items-center gap-2">
                                     <nonStudioMultiTrack.icon className="w-5 h-5" />
                                    {nonStudioMultiTrack.name}
                                </CardTitle>
                                <CardDescription>
                                    <span className="text-3xl font-bold">{nonStudioMultiTrack.price}</span>
                                    <span className="text-sm text-muted-foreground"> {nonStudioMultiTrack.priceDescription}</span>
                                    <br/>
                                     <span className="font-semibold">{nonStudioMultiTrack.renewal}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-6 pt-0">
                                <ul className="space-y-3">
                                    {nonStudioMultiTrack.features.map((feature) => (
                                        <li key={feature} className="flex items-start gap-3 text-sm">
                                            <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                            <span className="text-muted-foreground">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                            <CardFooter className="p-6">
                                <Link href={mailtoLink} className="w-full">
                                    <Button className="w-full" size="lg">{nonStudioMultiTrack.cta}</Button>
                                </Link>
                            </CardFooter>
                        </Card>

                        {/* 1 Song Non-Studio Package */}
                        <Card className="flex flex-col shadow-sm">
                            <CardHeader className="p-6">
                                <CardTitle className="text-xl flex items-center gap-2">
                                     <nonStudioSingleTrack.icon className="w-5 h-5" />
                                    {nonStudioSingleTrack.name}
                                </CardTitle>
                                <CardDescription>
                                    <span className="text-3xl font-bold">{nonStudioSingleTrack.price}</span>
                                    <span className="text-sm text-muted-foreground"> {nonStudioSingleTrack.priceDescription}</span>
                                    <br/>
                                     <span className="font-semibold">{nonStudioSingleTrack.renewal}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-6 pt-0">
                                <ul className="space-y-3">
                                    {nonStudioSingleTrack.features.map((feature) => (
                                        <li key={feature} className="flex items-start gap-3 text-sm">
                                            <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />
                                            <span className="text-muted-foreground">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                            <CardFooter className="p-6">
                                 <Link href={mailtoLink} className="w-full">
                                    <Button className="w-full" variant="outline">{nonStudioSingleTrack.cta}</Button>
                                </Link>
                            </CardFooter>
                        </Card>
                     </div>
                </section>

            </main>
        </div>
    );
}
