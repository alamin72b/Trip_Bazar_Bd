import { Resend } from 'resend';
import { createTransport } from 'nodemailer';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendOtpEmail(email: string, otp: string) {
  const subject = 'Your Trip Bazar BD verification code';

  const html = `
    <div>
      <h2>Email Verification</h2>
      <p>Your Trip Bazar BD verification code is:</p>
      <h1>${otp}</h1>
      <p>This code will expire in 10 minutes.</p>
      <p>If you did not request this code, ignore this email.</p>
    </div>
  `;

  const text = `Your Trip Bazar BD verification code is ${otp}. It expires in 10 minutes.`;

  if (process.env.NODE_ENV === 'development') {
    const transporter = createTransport({
      host: process.env.MAILTRAP_HOST,
      port: Number(process.env.MAILTRAP_PORT),
      auth: {
        user: process.env.MAILTRAP_USER,
        pass: process.env.MAILTRAP_PASS,
      },
    });

    return transporter.sendMail({
      from: 'Trip Bazar BD <no-reply@tripbazarbd.test>',
      to: email,
      subject,
      html,
      text,
    });
  }

  const { data, error } = await resend.emails.send({
    from: 'Trip Bazar BD <onboarding@resend.dev>',
    to: email,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
