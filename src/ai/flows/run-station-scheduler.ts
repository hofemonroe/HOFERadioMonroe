
'use server';

/**
 * @fileOverview A background flow to run a station's song scheduler.
 * This flow is designed to be long-running and will manage the automated
 * advancement of songs for a specific station.
 * 
 * @deprecated This flow is not suitable for long-running processes and is replaced by direct instantiation in dev.ts.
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
    console.warn(`[${stationId}] DEPRECATED: runStationScheduler flow was called. Schedulers should be started directly in dev.ts.`);
    
    // This is kept for historical purposes but won't be called by the fixed dev.ts
    const scheduler = new SongScheduler(stationId);
    scheduler.start();
  }
);
    
