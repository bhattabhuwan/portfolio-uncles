import crypto from 'node:crypto';
import { getDatabase, isVercelRuntime } from './database';

export const sessionLifetimeSeconds = 8 * 60 * 60;

let localSecret;
const localSessions = globalThis.portfolioAuthSessions ||= new Map();

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret) {
    if (secret.length < 32) {
      const error = new Error('SESSION_SECRET must contain at least 32 characters.');
      error.status = 503;
      throw error;
    }
    return secret;
  }
  if (isVercelRuntime()) {
    const error = new Error('Set SESSION_SECRET to a random value of at least 32 characters.');
    error.status = 503;
    throw error;
  }
  localSecret ||= crypto.randomBytes(32).toString('base64url');
  return localSecret;
}

function accountVersion(account, secret) {
  return crypto.createHmac('sha256', secret).update(account.salt).update(':').update(account.hash).digest('hex');
}

export function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

export async function issueSession(account) {
  const secret = getSecret();
  const id = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(32).toString('hex');
  const expiresAt = Math.floor(Date.now() / 1000) + sessionLifetimeSeconds;
  const payload = Buffer.from(JSON.stringify({
    id,
    username: account.username,
    version: accountVersion(account, secret),
    csrf,
    expiresAt
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sessionHash = crypto.createHash('sha256').update(id).digest('hex');
  const sql = getDatabase();
  if (sql) {
    await sql`DELETE FROM admin_sessions WHERE expires_at <= NOW()`;
    await sql`INSERT INTO admin_sessions (session_hash, expires_at)
      VALUES (${sessionHash}, ${new Date(expiresAt * 1000)})`;
  } else {
    for (const [hash, expiry] of localSessions) {
      if (expiry <= Math.floor(Date.now() / 1000)) localSessions.delete(hash);
    }
    localSessions.set(sessionHash, expiresAt);
  }
  return { token: `${payload}.${signature}`, csrf };
}

export async function readSession(token, account) {
  if (typeof token !== 'string' || !account) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;
  const secret = getSecret();
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(signature, expected)) return null;
  let session;
  try {
    session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (session.username !== account.username ||
      session.version !== accountVersion(account, secret) ||
      typeof session.csrf !== 'string' ||
      typeof session.id !== 'string' ||
      !Number.isSafeInteger(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)) return null;
  const sessionHash = crypto.createHash('sha256').update(session.id).digest('hex');
  const sql = getDatabase();
  if (sql) {
    const rows = await sql`SELECT session_hash FROM admin_sessions
      WHERE session_hash = ${sessionHash} AND expires_at > NOW()`;
    if (!rows.length) return null;
  } else if (localSessions.get(sessionHash) !== session.expiresAt) {
    return null;
  }
  return { csrf: session.csrf, sessionHash };
}

export async function revokeSession(session) {
  if (!session) return;
  const sql = getDatabase();
  if (sql) {
    await sql`DELETE FROM admin_sessions WHERE session_hash = ${session.sessionHash}`;
    return;
  }
  localSessions.delete(session.sessionHash);
}
