import crypto from 'node:crypto';
import { getDatabase } from './database';
import { readContent } from './portfolio';
import { changePassword, readAccount, validCredentials } from './account';
import { sendMail } from './mailer';
import { safeEqual } from './session';

const codeLifetimeMinutes = 15;
const resendSeconds = 60;
const maxCodeAttempts = 5;
const localReset = globalThis.portfolioPasswordReset ||= { current: null };

const hashCode = (code) => crypto.createHash('sha256').update(`reset:${code}`).digest('hex');

async function ensureTable(sql) {
  await sql`CREATE TABLE IF NOT EXISTS password_resets (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    code_hash CHAR(64) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
}

export async function resetEmail() {
  const configured = process.env.ADMIN_RESET_EMAIL?.trim();
  if (configured) return configured;
  return (await readContent()).email?.trim() || '';
}

export function maskEmail(email) {
  const [name, domain] = email.split('@');
  return `${name.slice(0, 2)}${'*'.repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

// Always resolves without revealing whether the username or email matched.
export async function requestReset(username) {
  const account = await readAccount();
  const email = await resetEmail();
  if (!account || !email || username !== account.username) return { sent: false };
  const sql = getDatabase();
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const record = { codeHash: hashCode(code), expiresAt: Date.now() + codeLifetimeMinutes * 60000 };
  if (sql) {
    await ensureTable(sql);
    const recent = await sql`SELECT 1 FROM password_resets WHERE id = 1 AND created_at > NOW() - make_interval(secs => ${resendSeconds})`;
    if (recent.length) return { sent: false, wait: true };
    await sql`INSERT INTO password_resets (id, code_hash, attempts, expires_at, created_at)
      VALUES (1, ${record.codeHash}, 0, ${new Date(record.expiresAt)}, NOW())
      ON CONFLICT (id) DO UPDATE SET code_hash = EXCLUDED.code_hash, attempts = 0, expires_at = EXCLUDED.expires_at, created_at = NOW()`;
  } else {
    if (localReset.current && Date.now() - localReset.current.createdAt < resendSeconds * 1000) return { sent: false, wait: true };
    localReset.current = { ...record, attempts: 0, createdAt: Date.now() };
  }
  await sendMail({
    to: email,
    subject: 'Your portfolio admin password reset code',
    text: `Your password reset code is ${code}.\n\nIt expires in ${codeLifetimeMinutes} minutes. If you did not request this, you can ignore this email.`
  });
  return { sent: true };
}

export async function confirmReset(username, code, newPassword) {
  const account = await readAccount();
  if (!account || username !== account.username || typeof code !== 'string' || !/^\d{6}$/.test(code)) return 'Invalid or expired code.';
  if (!validCredentials(account.username, newPassword)) return 'New password must contain 12–128 characters.';
  const sql = getDatabase();
  let valid = false;
  if (sql) {
    await ensureTable(sql);
    const rows = await sql`UPDATE password_resets SET attempts = attempts + 1
      WHERE id = 1 AND expires_at > NOW() AND attempts < ${maxCodeAttempts} RETURNING code_hash`;
    valid = rows.length > 0 && safeEqual(rows[0].code_hash.trim(), hashCode(code));
    if (valid) await sql`DELETE FROM password_resets WHERE id = 1`;
  } else {
    const current = localReset.current;
    if (current && current.expiresAt > Date.now() && current.attempts < maxCodeAttempts) {
      current.attempts++;
      valid = safeEqual(current.codeHash, hashCode(code));
      if (valid) localReset.current = null;
    }
  }
  if (!valid) return 'Invalid or expired code.';
  await changePassword(account, newPassword);
  return null;
}
