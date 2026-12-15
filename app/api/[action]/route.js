import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { readContent, validateContent, writeContent } from '../../../lib/portfolio';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const state = globalThis.portfolioAuthState ||= { sessions: new Map(), attempts: { count: 0, until: 0 } };
const maxBody = 128 * 1024;
const sessionLifetime = 8 * 60 * 60 * 1000;

function send(body, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readJson(request) {
  let size = 0;
  const chunks = [];
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.length;
      if (size > maxBody) {
        const error = new Error('Request is too large.');
        error.status = 413;
        throw error;
      }
      chunks.push(chunk);
    }
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Invalid JSON.');
    error.status = 400;
    throw error;
  }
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
    if (request.method === 'GET' && action === 'session') {
      const session = getSession(request);
      return session ? send({ csrf: session.csrf }) : send({ error: 'Please sign in.' }, 401);
    }
    if (request.method === 'POST' && action === 'login') {
      if (!sameOrigin(request)) return send({ error: 'Invalid request origin.' }, 403);
      const password = process.env.ADMIN_PASSWORD;
      if (!password || password.length < 12) return send({ error: 'Set ADMIN_PASSWORD to at least 12 characters and restart the server.' }, 503);
      if (state.attempts.until > Date.now() && state.attempts.count >= 10) return send({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
      const body = await readJson(request);
      const supplied = body && typeof body.password === 'string' ? body.password : '';
      const expectedHash = crypto.createHash('sha256').update(password).digest();
      const suppliedHash = crypto.createHash('sha256').update(supplied).digest();
      if (!crypto.timingSafeEqual(expectedHash, suppliedHash)) {
        if (state.attempts.until <= Date.now()) state.attempts = { count: 0, until: Date.now() + 15 * 60 * 1000 };
        state.attempts.count++;
        return send({ error: 'Incorrect password.' }, 401);
      }
      state.attempts = { count: 0, until: 0 };
      const id = crypto.randomBytes(32).toString('hex');
      const csrf = crypto.randomBytes(32).toString('hex');
      state.sessions.set(id, { csrf, expires: Date.now() + sessionLifetime });
      const response = send({ csrf });
      response.cookies.set('portfolio_session', id, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 28800 });
      return response;
    }
    if ((request.method === 'PUT' && action === 'content') || (request.method === 'POST' && action === 'logout')) {
      const session = getSession(request);
      if (!session) return send({ error: 'Please sign in.' }, 401);
      if (!sameOrigin(request) || request.headers.get('x-csrf-token') !== session.csrf) return send({ error: 'Invalid request.' }, 403);
      if (action === 'logout') {
        state.sessions.delete(request.cookies.get('portfolio_session').value);
        const response = send({ ok: true });
        response.cookies.set('portfolio_session', '', { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 0 });
        return response;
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
