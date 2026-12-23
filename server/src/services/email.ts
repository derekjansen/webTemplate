import fs from 'node:fs/promises';
import path from 'node:path';
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';

interface Mail {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

let transportPromise: Promise<Transporter> | null = null;

async function createTransport(): Promise<Transporter> {
  if (env.smtp.host) {
    console.log(`[email] Using SMTP server ${env.smtp.host}`);
    return nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  }
  if (env.isProd) {
    console.warn('[email] SMTP_HOST is not set. Emails will NOT be delivered.');
    return nodemailer.createTransport({ jsonTransport: true });
  }
  try {
    // Free throwaway test inbox from nodemailer's Ethereal service. Nothing reaches real people.
    const account = await Promise.race([
      nodemailer.createTestAccount(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000)),
    ]);
    console.log('[email] Dev mode: sending to an Ethereal test inbox (open the preview links that get logged).');
    return nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    });
  } catch {
    console.log('[email] Dev mode: offline, emails are only saved to server/.data/outbox');
    return nodemailer.createTransport({ jsonTransport: true });
  }
}

/** In development, keep a copy of each email as an HTML file you can open in a browser. */
async function saveToOutbox(mail: Mail) {
  if (env.isProd) return;
  const dir = path.join(env.paths.data, 'outbox');
  await fs.mkdir(dir, { recursive: true });
  const to = (Array.isArray(mail.to) ? mail.to[0] : mail.to).replace(/[^a-z0-9@._-]/gi, '_');
  const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}_${Math.random().toString(36).slice(2, 6)}_${to}.html`);
  await fs.writeFile(file, `<!-- To: ${mail.to} | Subject: ${mail.subject} -->\n${mail.html}`);
  console.log(`[email] Saved copy: ${path.relative(process.cwd(), file)}`);
}

export async function sendMail(mail: Mail): Promise<void> {
  if (Array.isArray(mail.to) && mail.to.length === 0) return;
  await saveToOutbox(mail).catch((e) => console.warn('[email] could not save outbox copy', e));
  transportPromise ??= createTransport();
  const transport = await transportPromise;
  const info = await transport.sendMail({ from: env.emailFrom, ...mail });
  const preview = nodemailer.getTestMessageUrl(info);
  console.log(`[email] Sent "${mail.subject}" to ${mail.to}${preview ? ` — preview: ${preview}` : ''}`);
}
