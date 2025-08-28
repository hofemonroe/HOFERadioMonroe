
"use client";

import { useState, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check, Headphones, Mic, Music, Loader2, FileMusic } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { sendSubmissionEmail } from '@/ai/flows/send-submission-email-flow';
import { useAuth } from '@/hooks/use-auth';

const studioTiers = [
    {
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
        tierId: 'studio_multi_track',
        trackCount: 3,
        isStudio: true,
    },
    {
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
        featured: false,
        tierId: 'studio_single_track',
        trackCount: 1,
        isStudio: true,
    },
];

const nonStudioTiers = [
     {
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
        cta: 'Submit Tracks',
        featured: true,
        tierId: 'non_studio_multi_track',
        trackCount: 3,
        isStudio: false,
    },
    {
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
        cta: 'Submit Track',
        featured: false,
        tierId: 'non_studio_single_track',
        trackCount: 1,
        isStudio: false,
    },
];

type Tier = typeof studioTiers[0];


const SubmissionForm = ({ tier, onFormSubmit, isSubmitting, userEmail }: { tier: Tier, onFormSubmit: (formData: FormData) => void, isSubmitting: boolean, userEmail: string }) => {
    const [fileNames, setFileNames] = useState<string[]>(Array(tier.trackCount).fill(''));
    const [multiFileNames, setMultiFileNames] = useState<Record<number, string[]>>({});

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
        const newFileNames = [...fileNames];
        newFileNames[index] = e.target.files?.[0]?.name || '';
        setFileNames(newFileNames);
    };

    const handleMultiFileChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
        const newFileNames = { ...multiFileNames };
        if(e.target.files) {
            newFileNames[index] = Array.from(e.target.files).map(f => f.name);
        } else {
            newFileNames[index] = [];
        }
        setMultiFileNames(newFileNames);
    }

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const uploadedFileNames = Array.from(formData.entries())
            .filter(([key, value]) => value instanceof File && value.name)
            .map(([key, value]) => (value as File).name)
            .join(', ');
        
        formData.append('trackLinks', `Files submitted: ${uploadedFileNames || 'No files selected'}`);
        
        onFormSubmit(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <input type="hidden" name="tierName" value={tier.name} />
            <div className="space-y-2">
                <Label htmlFor="artistName">Artist Name</Label>
                <Input id="artistName" name="artistName" required disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="artistEmail">Contact Email</Label>
                <Input id="artistEmail" name="artistEmail" type="email" value={userEmail} required disabled />
            </div>
             <div className="space-y-2">
                <Label>Your Track(s)</Label>
                <div className="space-y-3">
                    {Array.from({ length: tier.trackCount }).map((_, index) => (
                         <div key={index} className="flex flex-col gap-2 p-3 border rounded-md">
                            <Label htmlFor={`track-${index}`} className="text-sm font-medium">Track {index + 1}</Label>
                            {tier.isStudio ? (
                                <>
                                    <Input
                                        id={`track-${index}`}
                                        name={`track-${index}`}
                                        type="file"
                                        accept="audio/mpeg, audio/wav"
                                        required
                                        disabled={isSubmitting}
                                        onChange={(e) => handleFileChange(e, index)}
                                    />
                                    {fileNames[index] && (
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <FileMusic className="w-3 h-3"/>
                                            <span>{fileNames[index]}</span>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <Input
                                        id={`track-${index}`}
                                        name={`track-${index}`}
                                        type="file"
                                        accept="audio/mpeg, audio/wav"
                                        required
                                        multiple
                                        disabled={isSubmitting}
                                        onChange={(e) => handleMultiFileChange(e, index)}
                                    />
                                    <p className="text-xs text-muted-foreground">Upload all stems for this song (e.g., vocals, instrumental).</p>
                                    {(multiFileNames[index] || []).map(name => (
                                         <div key={name} className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <FileMusic className="w-3 h-3"/>
                                            <span>{name}</span>
                                        </div>
                                    ))}
                                </>
                            )}
                        </div>
                    ))}
                </div>
                 <p className="text-xs text-muted-foreground pt-2">Payment will be requested after we review your submission.</p>
            </div>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="ghost" disabled={isSubmitting}>Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Submit for Review
                </Button>
            </DialogFooter>
        </form>
    );
};


export default function ClientsPage() {
    const { toast } = useToast();
    const { user } = useAuth();
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedTier, setSelectedTier] = useState<Tier | null>(null);

    const handleTierSelect = (tier: Tier) => {
        if (!user) {
            toast({
                title: 'Please Log In',
                description: 'You need to be logged in to submit music.',
                variant: 'destructive',
            });
            router.push('/login');
        } else {
            setSelectedTier(tier);
        }
    };

    const handleFormSubmit = async (formData: FormData) => {
        setIsSubmitting(true);
        try {
            const tierName = formData.get('tierName') as string;
            const artistName = formData.get('artistName') as string;
            const artistEmail = formData.get('artistEmail') as string;
            const trackLinks = formData.get('trackLinks') as string;
            
            await sendSubmissionEmail({ tierName, artistName, artistEmail, trackLinks });

            toast({
                title: 'Submission Sent!',
                description: "We've received your submission and will be in touch shortly.",
            });
            setSelectedTier(null);
        } catch (error) {
            console.error('Failed to send submission email:', error);
            toast({
                variant: 'destructive',
                title: 'Submission Failed',
                description: 'Could not send your submission. Please try again.',
            });
        } finally {
            setIsSubmitting(false);
        }
    };


    const renderTierCard = (tier: Tier) => (
         <Card key={tier.name} className={`flex flex-col ${tier.featured ? 'border-primary shadow-primary/20 shadow-lg' : ''}`}>
            <CardHeader className="p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                     <tier.icon className="w-5 h-5" />
                    {tier.name}
                </CardTitle>
                <CardDescription>
                    <span className="text-3xl font-bold">{tier.price}</span>
                    <span className="text-sm text-muted-foreground"> {tier.priceDescription}</span>
                    <br/>
                     <span className="font-semibold">{tier.renewal}</span>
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
                 <Button 
                    className="w-full" 
                    size="lg" 
                    variant={tier.featured ? 'default' : 'outline'}
                    onClick={() => handleTierSelect(tier)}
                >
                    {tier.cta}
                </Button>
            </CardFooter>
        </Card>
    );

    return (
        <Dialog open={!!selectedTier} onOpenChange={(isOpen) => !isOpen && setSelectedTier(null)}>
            <div className="flex flex-col min-h-screen bg-background">
                <Header />
                <main className="flex-1">
                    <section id="studio-artists" className="text-center py-12 md:py-20 px-4 bg-secondary/50">
                        <h1 className="text-3xl md:text-4xl font-bold text-primary">Studio Artist Packages</h1>
                        <p className="mt-3 max-w-2xl mx-auto text-md text-muted-foreground">
                           These packages are exclusively for artists who record their music at HOFE Radio Studios.
                           Choose the rotation plan that best fits your promotional needs.
                        </p>
                    </section>

                    <section className="container mx-auto py-12 md:py-20 px-4">
                        <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
                            {studioTiers.map(renderTierCard)}
                        </div>
                    </section>
                    
                    <section id="non-studio-artists" className="text-center py-12 md:py-20 px-4 border-t">
                        <h2 className="text-3xl font-bold">Non-Studio Artist</h2>
                        <p className="mt-4 max-w-2xl mx-auto text-muted-foreground">
                            To ensure broadcast quality, all tracks submitted for rotation must be mixed to match our sound quality by our studio engineers. 
                            This is a required first step before your music can be considered for airplay.
                        </p>
                         <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto mt-8">
                             {nonStudioTiers.map(renderTierCard)}
                         </div>
                    </section>
                </main>
            </div>
             {selectedTier && user && (
                 <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Submission for: {selectedTier.name}</DialogTitle>
                    </DialogHeader>
                    <SubmissionForm 
                        tier={selectedTier}
                        onFormSubmit={handleFormSubmit}
                        isSubmitting={isSubmitting}
                        userEmail={user.email || ''}
                    />
                </DialogContent>
            )}
        </Dialog>
    );
}
