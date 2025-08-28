
import { config } from 'dotenv';
config();

import '@/ai/flows/send-welcome-email.ts';
import '@/ai/flows/send-submission-email-flow.ts';
import '@/ai/flows/send-artist-notification-flow.ts';
import { runStationScheduler } from '@/ai/flows/run-station-scheduler';

// Start the station schedulers
runStationScheduler({ stationId: 'monroe' });
runStationScheduler({ stationId: 'atlanta' });
    