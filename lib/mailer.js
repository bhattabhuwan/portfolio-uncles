import nodemailer from 'nodemailer';
import { isVercelRuntime } from './database';

export function mailIsConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail({ to, subject, text }) {
  if (!mailIsConfigured()) {
    if (isVercelRuntime()) {
      const error = new Error('Email is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS.');
      error.status = 503;
      throw error;
    }
    console.log(`[mail not configured] To: ${to}\nSubject: ${subject}\n${text}`);
    return;
  }
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transport.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text });
}
