
'use server';

/**
 * @fileOverview A flow to handle skipping the current song on a station.
 */

import { ai } from '@/ai/genkit';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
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
    console.log(`[${stationId}] Received request to skip song. Writing command to Firestore.`);
    // Note: This path uses a subcollection within 'stationCommands' for organization.
    // e.g., /stationCommands/monroe/commands/{commandId}
    const commandsRef = collection(db, 'stationCommands', stationId, 'commands');
    try {
        await addDoc(commandsRef, {
            command: 'skip',
            createdAt: serverTimestamp(), // Use server-side timestamp for reliability
        });
        console.log(`[${stationId}] Successfully wrote 'skip' command to Firestore.`);
    } catch (error) {
        console.error(`[${stationId}] FATAL: Failed to write skip command to Firestore. This indicates a potential permissions or configuration issue.`, error);
        // This error is re-thrown to be caught by the client-side caller, which can then display a toast.
        throw new Error('Failed to issue skip command.');
    }
  }
);
