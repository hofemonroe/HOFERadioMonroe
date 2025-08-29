
import { config } from 'dotenv';
config();

// This file is now dedicated to running the background scheduler process in development.

import { SongScheduler } from '@/services/song-scheduler';

// This is a long-running background process that manages the radio station's music.
// In a real production environment, this would be a separate service.
// For this example, we run it as part of the Genkit development server.
const stationScheduler = new SongScheduler('monroe');
stationScheduler.start();

// Flows are used by the Next.js application and should not be imported here.
// This process is ONLY for the scheduler.
