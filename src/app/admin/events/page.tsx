
"use client";

import { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CalendarPlus, Edit, Trash2, ImageUp, AlertTriangle } from 'lucide-react';
import Header from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Event, getEvents, createEvent, updateEvent, deleteEvent, CreatableEvent, UpdatableEvent } from '@/services/event-service';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import Image from 'next/image';

const ADMIN_EMAIL = "admin@hofe.radio";

const EventForm = ({ event, onFormSubmit, isSaving }: { event?: Event | null, onFormSubmit: (formData: FormData) => void, isSaving: boolean }) => {
    const [preview, setPreview] = useState<string | null>(event?.imageUrl || null);
    
    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            setPreview(URL.createObjectURL(e.target.files[0]));
        }
    }
    
    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        onFormSubmit(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
             <div className="space-y-2">
                <Label htmlFor="title">Event Title</Label>
                <Input id="title" name="title" defaultValue={event?.title} required disabled={isSaving} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input id="date" name="date" type="date" defaultValue={event ? format(event.date.toDate(), 'yyyy-MM-dd') : ''} required disabled={isSaving} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="time">Time</Label>
                    <Input id="time" name="time" defaultValue={event?.time} required disabled={isSaving} />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" defaultValue={event?.location} required disabled={isSaving} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" defaultValue={event?.description} required disabled={isSaving} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="image">Event Image</Label>
                <Input id="image" name="image" type="file" accept="image/*" onChange={handleImageChange} disabled={isSaving} />
                {preview && <Image src={preview} alt="Event preview" width={200} height={100} className="rounded-md object-cover mt-2" />}
            </div>
            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="ghost" disabled={isSaving}>Cancel</Button></DialogClose>
                <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {event ? 'Save Changes' : 'Create Event'}
                </Button>
            </DialogFooter>
        </form>
    );
};

export default function AdminEventsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();

    const [events, setEvents] = useState<Event[]>([]);
    const [isLoadingEvents, setIsLoadingEvents] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    
    // State to control dialog visibility
    const [isCreateDialogOpen, setCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setEditDialogOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);

    const fetchEvents = useCallback(async () => {
        try {
            setIsLoadingEvents(true);
            const fetchedEvents = await getEvents();
            // Sort events by date, newest first
            fetchedEvents.sort((a, b) => b.date.toMillis() - a.date.toMillis());
            setEvents(fetchedEvents);
        } catch (error) {
            console.error("Failed to fetch events:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch events.' });
        } finally {
            setIsLoadingEvents(false);
        }
    }, [toast]);

    useEffect(() => {
        if (!authLoading) {
            if (!user || user.email !== ADMIN_EMAIL) {
                toast({ variant: 'destructive', title: 'Unauthorized', description: 'You do not have permission to access this page.' });
                router.push('/');
            } else {
                fetchEvents();
            }
        }
    }, [user, authLoading, router, toast, fetchEvents]);

    const handleCreateSubmit = async (formData: FormData) => {
        const imageFile = formData.get('image') as File;
        if (!imageFile || imageFile.size === 0) {
            toast({ variant: 'destructive', title: 'Image Required', description: 'Please select an image for the event.' });
            return;
        }

        const eventData: CreatableEvent = {
            title: formData.get('title') as string,
            date: Timestamp.fromDate(new Date(formData.get('date') as string)),
            time: formData.get('time') as string,
            location: formData.get('location') as string,
            description: formData.get('description') as string,
        };

        setIsSaving(true);
        setUploadProgress(0);
        try {
            await createEvent(eventData, imageFile, setUploadProgress);
            toast({ title: 'Success', description: 'Event created successfully.' });
            fetchEvents();
            setCreateDialogOpen(false); // Close dialog on success
        } catch (error) {
            console.error("Failed to create event:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to create event.' });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleUpdateSubmit = async (formData: FormData) => {
        if (!editingEvent) return;

        const imageFile = formData.get('image') as File | null;

        const eventData: UpdatableEvent = {
            title: formData.get('title') as string,
            date: Timestamp.fromDate(new Date(formData.get('date') as string)),
            time: formData.get('time') as string,
            location: formData.get('location') as string,
            description: formData.get('description') as string,
        };
        
        setIsSaving(true);
        setUploadProgress(0);
        try {
            await updateEvent(editingEvent.id, eventData, imageFile, setUploadProgress);
            toast({ title: 'Success', description: 'Event updated successfully.' });
            fetchEvents();
            setEditDialogOpen(false); // Close dialog
            setEditingEvent(null);
        } catch (error) {
            console.error("Failed to update event:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to update event.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (eventToDelete: Event) => {
        try {
            await deleteEvent(eventToDelete);
            toast({ title: 'Success', description: 'Event deleted.' });
            fetchEvents();
        } catch (error) {
            console.error("Failed to delete event:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete event.' });
        }
    }

    if (authLoading || !user || user.email !== ADMIN_EMAIL) {
        return (
            <div className="flex justify-center items-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-background">
            <Header />
            <main className="flex-1 container mx-auto p-4 md:p-8">
                <Card className="max-w-4xl mx-auto">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <CardTitle>Manage Events</CardTitle>
                             <Dialog open={isCreateDialogOpen} onOpenChange={setCreateDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <CalendarPlus className="mr-2 h-4 w-4" />
                                        Create New Event
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>New Event Details</DialogTitle>
                                    </DialogHeader>
                                    <EventForm onFormSubmit={handleCreateSubmit} isSaving={isSaving}/>
                                    {isSaving && <Progress value={uploadProgress} className="w-full mt-2" />}
                                </DialogContent>
                            </Dialog>
                        </div>
                        <CardDescription>Create, edit, and delete events for the public events page.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       {isLoadingEvents ? (
                            <div className="flex justify-center items-center py-8">
                                <Loader2 className="h-8 w-8 animate-spin" />
                            </div>
                        ) : events.length > 0 ? (
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Event</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {events.map((event) => (
                                        <TableRow key={event.id}>
                                            <TableCell className="font-medium">{event.title}</TableCell>
                                            <TableCell>{format(event.date.toDate(), 'PPP')}</TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Dialog open={editingEvent?.id === event.id && isEditDialogOpen} onOpenChange={(isOpen) => {
                                                    if (!isOpen) {
                                                        setEditingEvent(null);
                                                    }
                                                    setEditDialogOpen(isOpen);
                                                }}>
                                                    <DialogTrigger asChild>
                                                        <Button variant="outline" size="icon" onClick={() => setEditingEvent(event)}>
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                         <DialogHeader>
                                                            <DialogTitle>Edit Event</DialogTitle>
                                                        </DialogHeader>
                                                        <EventForm event={editingEvent} onFormSubmit={handleUpdateSubmit} isSaving={isSaving}/>
                                                        {isSaving && <Progress value={uploadProgress} className="w-full mt-2" />}
                                                    </DialogContent>
                                                </Dialog>
                                                
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="icon">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle className="flex items-center gap-2">
                                                                <AlertTriangle className="text-destructive"/> Are you sure?
                                                            </AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                This action will permanently delete the event "{event.title}".
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDelete(event)}>
                                                                Yes, delete
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>

                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <p className="text-center text-muted-foreground py-8">No events found. Create one to get started!</p>
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}

    