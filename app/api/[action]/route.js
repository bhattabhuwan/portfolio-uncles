import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { readContent, validateContent, writeContent } from '../../../lib/portfolio';
import { changePassword, createAccount, readAccount, validCredentials, verifyPassword } from '../../../lib/account';
import { detectMedia, limits, saveMedia } from '../../../lib/media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const state = globalThis.portfolioAuthState ||= { sessions: new Map(), attempts: { count: 0, until: 0 } };
const maxBody = 128 * 1024;
const sessionLifetime = 8 * 60 * 60 * 1000;

function send(body, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readBody(request, limit) {
  let size = 0;
  const chunks = [];
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.length;
      if (size > limit) {
        const error = new Error('Request is too large.');
        error.status = 413;
        throw error;
      }
      chunks.push(chunk);
    }
  }
  return Buffer.concat(chunks);
}

async function readJson(request) {
  const body = await readBody(request, maxBody);
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    const error = new Error('Invalid JSON.');
    error.status = 400;
    throw error;
  }
}

function startSession() {
  const id = crypto.randomBytes(32).toString('hex');
  const csrf = crypto.randomBytes(32).toString('hex');
  state.sessions.set(id, { csrf, expires: Date.now() + sessionLifetime });
  const response = send({ csrf });
  response.cookies.set('portfolio_session', id, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 28800 });
  return response;
}

function getSession(request) {
  const id = request.cookies.get('portfolio_session')?.value;
  const session = state.sessions.get(id);
  if (!session) return null;
  if (session.expires <= Date.now()) {
    state.sessions.delete(id);
    return null;
  }
  return session;
}

function sameOrigin(request) {
  return request.headers.get('origin') === `http://${request.headers.get('host')}`;
}

async function handle(request, context) {
  try {
    const { action } = await context.params;
    if (request.method === 'GET' && action === 'content') return send(await readContent());
    if (request.method === 'GET' && action === 'setup') return send({ configured: Boolean(await readAccount()) });
    if (request.method === 'GET' && action === 'session') {
      const session = getSession(request);
      return session ? send({ csrf: session.csrf }) : send({ error: 'Please sign in.' }, 401);
    }
    if (request.method === 'POST' && action === 'setup') {
      if (!sameOrigin(request)) return send({ error: 'Invalid request origin.' }, 403);
      if (await readAccount()) return send({ error: 'An administrator account already exists.' }, 409);
      const body = await readJson(request);
      if (!body || !validCredentials(body.username, body.password)) return send({ error: 'Use a 3–50 character username and a password of 12–128 characters.' }, 400);
      if (!await createAccount(body.username, body.password)) return send({ error: 'An administrator account already exists.' }, 409);
      return startSession();
    }
    if (request.method === 'POST' && action === 'login') {
      if (!sameOrigin(request)) return send({ error: 'Invalid request origin.' }, 403);
      if (state.attempts.until > Date.now() && state.attempts.count >= 10) return send({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
      const body = await readJson(request);
      const account = await readAccount();
      if (!account || !body || body.username !== account.username || !await verifyPassword(account, body.password)) {
        if (state.attempts.until <= Date.now()) state.attempts = { count: 0, until: Date.now() + 15 * 60 * 1000 };
        state.attempts.count++;
        return send({ error: 'Incorrect username or password.' }, 401);
      }
      const currentAccount = await readAccount();
      if (!currentAccount || currentAccount.hash !== account.hash || state.passwordChanging) return send({ error: 'Account changed. Please sign in again.' }, 401);
      state.attempts = { count: 0, until: 0 };
      return startSession();
    }
    if ((request.method === 'PUT' && action === 'content') ||
        (request.method === 'POST' && ['logout', 'upload', 'password'].includes(action))) {
      const session = getSession(request);
      if (!session) return send({ error: 'Please sign in.' }, 401);
      if (!sameOrigin(request) || request.headers.get('x-csrf-token') !== session.csrf) return send({ error: 'Invalid request.' }, 403);
      if (action === 'logout') {
        state.sessions.delete(request.cookies.get('portfolio_session').value);
        const response = send({ ok: true });
        response.cookies.set('portfolio_session', '', { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 0 });
        return response;
      }
      if (action === 'upload') {
        const kind = request.headers.get('x-upload-kind');
        if (!Object.hasOwn(limits, kind)) return send({ error: 'Invalid upload type.' }, 400);
        const buffer = await readBody(request, limits[kind]);
        const extension = detectMedia(buffer, kind);
        if (!extension) return send({ error: 'Unsupported or invalid file. Use JPG, PNG, WebP, MP4, WebM, or PDF as appropriate.' }, 400);
        return send({ url: await saveMedia(buffer, extension) });
      }
      if (action === 'password') {
        if (state.passwordChanging) return send({ error: 'A password change is already in progress.' }, 409);
        state.passwordChanging = true;
        try {
          const body = await readJson(request);
          const account = await readAccount();
          if (!body || !await verifyPassword(account, body.currentPassword)) return send({ error: 'Current password is incorrect.' }, 401);
          if (!validCredentials(account.username, body.newPassword)) return send({ error: 'New password must contain 12–128 characters.' }, 400);
          await changePassword(account, body.newPassword);
          state.sessions.clear();
          return startSession();
        } finally {
          state.passwordChanging = false;
        }
      }
      const content = await readJson(request);
      const error = validateContent(content);
      if (error) return send({ error }, 400);
      await writeContent(content);
      return send({ ok: true });
    }
    return send({ error: 'Not found.' }, 404);
  } catch (error) {
    console.error('Request failed:', error);
    return send({ error: error.status ? error.message : 'Something went wrong on the server.' }, error.status || 500);
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
