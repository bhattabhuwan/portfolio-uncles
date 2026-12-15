import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { dataDirectory } from './portfolio';

const scrypt = promisify(crypto.scrypt);
const accountFile = () => path.join(dataDirectory(), 'admin.json');

export async function readAccount() {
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
}
