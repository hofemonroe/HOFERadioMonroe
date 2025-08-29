
'use server';

/**
 * @fileOverview A flow to handle skipping the current song on a station.
 */

import { ai } from '@/ai/genkit';
import { getScheduler } from '@/services/song-scheduler';
import { z } from 'zod';

const SkipSongSchema = z.object({
  stationId: z.string().describe("The ID of the station to skip the song for."),
});
export type SkipSongInput = z.infer<typeof SkipSongSchema>;

export async function skipSong(input: SkipSongInput): Promise<void> {
  return skipSongFlow(input);
}


const skipSongFlow = ai.defineFlow(
  {
    name: 'skipSongFlow',
    inputSchema: SkipSongSchema,
    outputSchema: z.void(),
  },
  async ({ stationId }) => {
    console.log(`[${stationId}] Received request to skip song.`);
    const scheduler = getScheduler(stationId);
    if (scheduler) {
      scheduler.skipSong();
    } else {
      console.error(`[${stationId}] Could not find scheduler instance to skip song.`);
      // In a real production app, you might want to try to recover or restart the scheduler.
      // For this example, we throw an error to make it clear something is wrong.
      throw new Error(`Scheduler for station ${stationId} not found.`);
    }
  }
);
