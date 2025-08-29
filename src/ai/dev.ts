
import { config } from 'dotenv';
config();

// This file is now dedicated to running the background scheduler process in development.

import { SongScheduler } from '@/services/song-scheduler';

// This is a long-running background process that manages the radio station's music.
// In a real production environment, this would be a separate service.
// For this example, we run it as part of the Genkit development server.
const stationScheduler = new SongScheduler('monroe');
stationScheduler.start();

// Import flows that are used by the application, so they are available to the dev server.
import './flows/skip-song-flow';
import './flows/send-artist-notification-flow';
import './flows/send-submission-email-flow';
import './flows/send-welcome-email';
