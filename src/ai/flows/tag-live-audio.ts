'use server';

/**
 * @fileOverview AI flow to tag the genre of live audio stream.
 *
 * - tagLiveAudio - A function that takes live audio stream data URI and returns identified music genre.
 * - TagLiveAudioInput - The input type for the tagLiveAudio function.
 * - TagLiveAudioOutput - The return type for the tagLiveAudio function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import wav from 'wav';

const TagLiveAudioInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      'Live audio stream as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
});
export type TagLiveAudioInput = z.infer<typeof TagLiveAudioInputSchema>;

const TagLiveAudioOutputSchema = z.object({
  genre: z.string().describe('Identified music genre of the live audio stream.'),
});
export type TagLiveAudioOutput = z.infer<typeof TagLiveAudioOutputSchema>;

export async function tagLiveAudio(input: TagLiveAudioInput): Promise<TagLiveAudioOutput> {
  return tagLiveAudioFlow(input);
}

const prompt = ai.definePrompt({
  name: 'tagLiveAudioPrompt',
  input: {schema: TagLiveAudioInputSchema},
  output: {schema: TagLiveAudioOutputSchema},
  prompt: `You are an AI expert in music genre identification.

You will receive a live audio stream and you will identify the music genre that is playing.

Analyze the following live audio stream and identify the music genre:

Audio Stream: {{media url=audioDataUri}}

Respond ONLY with the identified music genre.  Do not include any other text.  For example, if the genre is Pop, respond with "Pop".`,
});

const tagLiveAudioFlow = ai.defineFlow(
  {
    name: 'tagLiveAudioFlow',
    inputSchema: TagLiveAudioInputSchema,
    outputSchema: TagLiveAudioOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
