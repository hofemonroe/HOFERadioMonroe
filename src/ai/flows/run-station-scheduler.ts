
'use server';

/**
 * @fileOverview A background flow to run a station's song scheduler.
 * This flow is designed to be long-running and will manage the automated
 * advancement of songs for a specific station.
 */

import { ai } from '@/ai/genkit';
import { SongScheduler } from '@/services/song-scheduler';
import { z } from 'zod';


const RunStationSchedulerSchema = z.object({
  stationId: z.string().describe("The ID of the station to run the scheduler for."),
});

export const runStationScheduler = ai.defineFlow(
  {
    name: 'runStationScheduler',
    inputSchema: RunStationSchedulerSchema,
    outputSchema: z.void(),
  },
  async ({ stationId }) => {
    console.log(`[${stationId}] Starting scheduler...`);

    const scheduler = new SongScheduler(stationId);

    // Start the scheduler. This will immediately check the station's state
    // and start the ticking process if needed.
    scheduler.start();

    console.log(`[${stationId}] Scheduler has been started and is now running in the background.`);
    
    // This flow completes its "setup" task by starting the scheduler,
    // but the scheduler itself continues to run asynchronously.
  }
);
    