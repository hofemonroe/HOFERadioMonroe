
import { config } from 'dotenv';
config();

import '@/ai/flows/send-welcome-email.ts';
import '@/ai/flows/send-submission-email-flow.ts';
import '@/ai/flows/send-artist-notification-flow.ts';
import { SongScheduler } from '@/services/song-scheduler';

// Start the station schedulers as long-running background processes
new SongScheduler('monroe').start();
new SongScheduler('atlanta').start();
    
