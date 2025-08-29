
import { config } from 'dotenv';
config();

import '@/ai/flows/send-welcome-email.ts';
import '@/ai/flows/send-submission-email-flow.ts';
import '@/ai/flows/send-artist-notification-flow.ts';
import '@/ai/flows/skip-song-flow.ts';

import { SongScheduler } from '@/services/song-scheduler';

// This is a long-running background process that manages the radio station's music.
// In a real production environment, this would be a separate service.
// For this example, we run it as part of the Genkit development server.
const stationScheduler = new SongScheduler('monroe');
stationScheduler.start();
    
