'use server';

/**
 * @fileOverview Flow to send a welcome email notification.
 *
 * - sendWelcomeEmail - A function that sends an email to the admin.
 * - WelcomeEmailInput - The input type for the sendWelcomeEmail function.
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


const WelcomeEmailInputSchema = z.object({
  userEmail: z.string().describe("The email address of the user who just signed up."),
});
export type WelcomeEmailInput = z.infer<typeof WelcomeEmailInputSchema>;


export async function sendWelcomeEmail(input: WelcomeEmailInput): Promise<void> {
  return sendWelcomeEmailFlow(input);
}

const sendWelcomeEmailFlow = ai.defineFlow(
  {
    name: 'sendWelcomeEmailFlow',
    inputSchema: WelcomeEmailInputSchema,
    outputSchema: z.void(),
  },
  async ({userEmail}) => {
    const adminEmail = "hofemonroe@gmail.com";
    const subject = "🎉 New User Signup on HOFE Radio!";
    const body = `A new user has signed up for HOFE Radio with the email: ${userEmail}`;
    
    // In a production app, you would have robust error handling here.
    await sendEmail(adminEmail, subject, body);
  }
);
