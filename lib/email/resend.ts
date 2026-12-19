import { Resend } from 'resend';
const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendOtpEmail(email: string, otp: string) {
  const { data, error } = await resend.emails.send({
    from: 'Trip Bazar BD <onboarding@resend.dev>',
    to: email,
    subject: 'Your Trip Bazar BD verification code',

    html: `
            <div>
                <h2>Email Verification</h2>
                <p>Your Trip Bazar BD verification code is:</p>
                <h1>${otp}</h1>
                <p>This code will expire in 10 minutes.</p>
                <p>If you did not request this code, ignore this email.</p>
            </div>
        `,

    text: `Your Trip Bazar BD verification code is ${otp}. It expires in 10 minutes.`,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
