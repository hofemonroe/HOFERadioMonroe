
'use server';

/**
 * @fileOverview Flow to send a music submission notification.
 *
 * - sendSubmissionEmail - A function that sends an email to the admin with submission details.
 * - SubmissionEmailInput - The input type for the sendSubmissionEmail function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// This is a placeholder for a real email sending service.
// In a real app, you would integrate with a service like SendGrid, Mailgun, etc.
async function sendEmail(to: string, subject: string, body: string) {
  console.log('------- EMAIL SIMULATION -------');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body: ${body}`);
  console.log('------------------------------');
  // In a real implementation, this would throw an error on failure.
  return Promise.resolve();
}


const SubmissionEmailInputSchema = z.object({
  tierName: z.string().describe("The name of the package/tier the artist is submitting for."),
  artistName: z.string().describe("The name of the artist."),
  artistEmail: z.string().describe("The contact email of the artist."),
  trackLinks: z.string().describe("A string containing the names of the files uploaded by the user."),
});
export type SubmissionEmailInput = z.infer<typeof SubmissionEmailInputSchema>;


export async function sendSubmissionEmail(input: SubmissionEmailInput): Promise<void> {
  return sendSubmissionEmailFlow(input);
}

const sendSubmissionEmailFlow = ai.defineFlow(
  {
    name: 'sendSubmissionEmailFlow',
    inputSchema: SubmissionEmailInputSchema,
    outputSchema: z.void(),
  },
  async ({ tierName, artistName, artistEmail, trackLinks }) => {
    const adminEmail = "hoferadio@gmail.com";
    const subject = `🎵 New Music Submission: ${artistName} - ${tierName}`;
    
    const body = `
A new music submission has been received.

Tier: ${tierName}
Artist Name: ${artistName}
Artist Email: ${artistEmail}

Uploaded Files:
${trackLinks}

Next steps: Review the submission and reply to the artist at ${artistEmail} with payment instructions. The files will need to be retrieved from the designated upload location.
    `;
    
    await sendEmail(adminEmail, subject, body);
  }
);
