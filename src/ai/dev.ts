
import { config } from 'dotenv';
config();

// This file is now dedicated to running the background scheduler process in development.

import { SongScheduler } from '@/services/song-scheduler';

// This is a long-running background process that manages the radio station's music.
// In a real production environment, this would be a separate service.
// For this example, we run it as part of the Genkit development server.
const stationScheduler = new SongScheduler('monroe');
stationScheduler.start();
    