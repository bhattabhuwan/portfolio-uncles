import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { dataDirectory } from './portfolio';
import { getDatabase, isVercelRuntime } from './database';

const scrypt = promisify(crypto.scrypt);
const accountFile = () => path.join(dataDirectory(), 'admin.json');
const loginWindow = 15 * 60 * 1000;
const loginLimit = 10;
const localAttempts = globalThis.portfolioLoginAttempts ||= new Map();

export async function readAccount() {
  const sql = getDatabase();
  if (sql) {
    let rows = await sql`SELECT username, salt, hash FROM admin_account WHERE id = 1`;
    if (!rows.length && isVercelRuntime()) {
      const username = process.env.PORTFOLIO_ADMIN_USERNAME;
      const password = process.env.PORTFOLIO_ADMIN_PASSWORD;
      if (validCredentials(username, password)) {
        const account = await makeAccount(username, password);
        await sql`INSERT INTO admin_account (id, username, salt, hash)
          VALUES (1, ${account.username}, ${account.salt}, ${account.hash})
          ON CONFLICT (id) DO NOTHING`;
        rows = await sql`SELECT username, salt, hash FROM admin_account WHERE id = 1`;
      }
    }
    return rows[0] || null;
  }
  try {
    return JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ accountFile(), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export function validCredentials(username, password) {
  return typeof username === 'string' && /^[a-zA-Z0-9._-]{3,50}$/.test(username) &&
    typeof password === 'string' && password.length >= 12 && password.length <= 128;
}

async function makeAccount(username, password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64)).toString('hex');
  return { username, salt, hash };
}

export async function verifyPassword(account, password) {
  if (!account || typeof password !== 'string' || password.length > 128 ||
      typeof account.salt !== 'string' || !/^[a-f0-9]{32}$/.test(account.salt) ||
      typeof account.hash !== 'string' || !/^[a-f0-9]{128}$/.test(account.hash)) return false;
  const hash = await scrypt(password, account.salt, 64);
  return crypto.timingSafeEqual(hash, Buffer.from(account.hash, 'hex'));
}

export async function createAccount(username, password) {
  const account = await makeAccount(username, password);
  const sql = getDatabase();
  if (sql) {
    const rows = await sql`INSERT INTO admin_account (id, username, salt, hash)
      VALUES (1, ${account.username}, ${account.salt}, ${account.hash})
      ON CONFLICT DO NOTHING
      RETURNING username`;
    return rows.length > 0;
  }
  await fs.mkdir(dataDirectory(), { recursive: true });
  const temp = `${accountFile()}.${crypto.randomBytes(8).toString('hex')}.tmp`;
  await fs.writeFile(temp, JSON.stringify(account) + '\n', { flag: 'wx', mode: 0o600 });
  try {
    await fs.link(temp, accountFile());
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  } finally {
    await fs.unlink(temp);
  }
}

export async function changePassword(account, password) {
  const replacement = await makeAccount(account.username, password);
  const sql = getDatabase();
  if (sql) {
    const rows = await sql`UPDATE admin_account SET salt = ${replacement.salt}, hash = ${replacement.hash}
      WHERE id = 1 RETURNING username, salt, hash`;
    if (!rows.length) throw new Error('The administrator account no longer exists.');
    return rows[0];
  }
  const temp = `${accountFile()}.${crypto.randomBytes(8).toString('hex')}.tmp`;
  try {
    await fs.writeFile(temp, JSON.stringify(replacement) + '\n', { flag: 'wx', mode: 0o600 });
    await fs.rename(temp, accountFile());
  } catch (error) {
    await fs.unlink(temp).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') console.error('Could not remove temporary account file:', cleanupError);
    });
    throw error;
  }
  return replacement;
}

export async function loginIsBlocked(clientHash) {
  const sql = getDatabase();
  if (sql) {
    const rows = await sql`SELECT attempts, window_expires_at > NOW() AS active
      FROM login_attempts WHERE client_hash = ${clientHash}`;
    if (!rows.length) return false;
    if (!rows[0].active) {
      await sql`DELETE FROM login_attempts WHERE client_hash = ${clientHash}`;
      return false;
    }
    return rows[0].attempts >= loginLimit;
  }
  const attempt = localAttempts.get(clientHash);
  if (!attempt || attempt.until <= Date.now()) {
    localAttempts.delete(clientHash);
    return false;
  }
  return attempt.count >= loginLimit;
}

export async function recordLoginFailure(clientHash) {
  const sql = getDatabase();
  if (sql) {
    await sql`INSERT INTO login_attempts (client_hash, attempts, window_expires_at)
      VALUES (${clientHash}, 1, NOW() + INTERVAL '15 minutes')
      ON CONFLICT (client_hash) DO UPDATE SET
        attempts = CASE WHEN login_attempts.window_expires_at <= NOW() THEN 1 ELSE login_attempts.attempts + 1 END,
        window_expires_at = CASE WHEN login_attempts.window_expires_at <= NOW()
          THEN NOW() + INTERVAL '15 minutes' ELSE login_attempts.window_expires_at END`;
    return;
  }
  const attempt = localAttempts.get(clientHash);
  if (!attempt || attempt.until <= Date.now()) {
    localAttempts.set(clientHash, { count: 1, until: Date.now() + loginWindow });
    return;
  }
  attempt.count++;
}

export async function clearLoginFailures(clientHash) {
  const sql = getDatabase();
  if (sql) {
    await sql`DELETE FROM login_attempts WHERE client_hash = ${clientHash}`;
    return;
  }
  localAttempts.delete(clientHash);
}
