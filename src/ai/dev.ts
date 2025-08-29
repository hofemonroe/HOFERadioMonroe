
import { config } from 'dotenv';
config();

import '@/ai/flows/send-welcome-email.ts';
import '@/ai/flows/send-submission-email-flow.ts';
import '@/ai/flows/send-artist-notification-flow.ts';

// The SongScheduler has been removed in favor of an Icecast streaming solution.
// The long-running background process is no longer needed.
    
