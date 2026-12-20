import nodemailer from 'nodemailer';
import { isVercelRuntime } from './database';

export function mailIsConfigured() {
  return Boolean(process.env.RESEND_API_KEY || (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS));
}

async function sendWithResend({ to, subject, text }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM || 'Portfolio Admin <onboarding@resend.dev>', to: [to], subject, text })
  });
  if (!response.ok) throw new Error(`Resend rejected the email (${response.status}): ${await response.text()}`);
}

export async function sendMail({ to, subject, text }) {
  if (!mailIsConfigured()) {
    if (isVercelRuntime()) {
      const error = new Error('Email is not configured. Set RESEND_API_KEY.');
      error.status = 503;
      throw error;
    }
    console.log(`[mail not configured] To: ${to}\nSubject: ${subject}\n${text}`);
    return;
  }
  if (process.env.RESEND_API_KEY) return sendWithResend({ to, subject, text });
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transport.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text });
}
