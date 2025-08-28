
'use server';

/**
 * @fileOverview Flow to send a notification to artists.
 *
 * - sendArtistNotification - A function that sends an email to a list of recipients.
 * - ArtistNotificationInput - The input type for the sendArtistNotification function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// This is a placeholder for a real email sending service.
// In a real app, you would integrate with a service like SendGrid, Mailgun, etc.
async function sendEmail(to: string, subject: string, body: string) {
  console.log('------- EMAIL SIMULATION -------');
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body:\n${body}`);
  console.log('------------------------------');
  // In a real implementation, this would throw an error on failure.
  return Promise.resolve();
}

const ArtistNotificationInputSchema = z.object({
  recipients: z.array(z.string().email()).describe("A list of email addresses to send the notification to."),
  subject: z.string().describe("The subject line of the email."),
  body: z.string().describe("The main content/body of the email."),
});
export type ArtistNotificationInput = z.infer<typeof ArtistNotificationInputSchema>;


export async function sendArtistNotification(input: ArtistNotificationInput): Promise<void> {
  return sendArtistNotificationFlow(input);
}

const sendArtistNotificationFlow = ai.defineFlow(
  {
    name: 'sendArtistNotificationFlow',
    inputSchema: ArtistNotificationInputSchema,
    outputSchema: z.void(),
  },
  async ({ recipients, subject, body }) => {
    // In a production app, you might send emails in parallel or use a bulk email service.
    for (const recipient of recipients) {
      try {
        await sendEmail(recipient, subject, body);
      } catch (error) {
        // Log the error but continue trying to send to other recipients
        console.error(`Failed to send email to ${recipient}:`, error);
      }
    }
  }
);

    