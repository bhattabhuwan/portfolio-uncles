import { neon } from '@neondatabase/serverless';

let client;
let clientUrl;

export function isVercelRuntime() {
  return process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
}

export function getDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (isVercelRuntime()) {
      const error = new Error('Set DATABASE_URL to a managed PostgreSQL connection string.');
      error.status = 503;
      throw error;
    }
    return null;
  }
  if (!client || clientUrl !== url) {
    client = neon(url);
    clientUrl = url;
  }
  return client;
}
