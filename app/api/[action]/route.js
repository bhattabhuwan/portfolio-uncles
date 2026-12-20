import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { handleUpload } from '@vercel/blob/client';
import { readContent, validateContent, writeContent } from '../../../lib/portfolio';
import { changePassword, clearLoginFailures, createAccount, loginIsBlocked, readAccount, recordLoginFailure, validCredentials, verifyPassword } from '../../../lib/account';
import { isVercelRuntime } from '../../../lib/database';
import { confirmReset, requestReset } from '../../../lib/password-reset';
import { detectMedia, limits, mediaTypesByKind, saveMedia } from '../../../lib/media';
import { sameOrigin } from '../../../lib/origin.mjs';
import { issueSession, readSession, revokeSession, safeEqual, sessionLifetimeSeconds } from '../../../lib/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const maxBody = 128 * 1024;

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

async function startSession(account) {
  const { token, csrf } = await issueSession(account);
  const response = send({ csrf });
  response.cookies.set('portfolio_session', token, {
    httpOnly: true,
    secure: isVercelRuntime(),
    sameSite: 'strict',
    path: '/',
    maxAge: sessionLifetimeSeconds
  });
  return response;
}

function getSession(request, account) {
  return readSession(request.cookies.get('portfolio_session')?.value, account);
}

async function handle(request, context) {
  try {
    const { action } = await context.params;
    if (request.method === 'GET' && action === 'content') return send(await readContent());
    if (request.method === 'GET' && action === 'setup') {
      const account = await readAccount();
      if (isVercelRuntime() && !account) return send({ error: 'Set PORTFOLIO_ADMIN_USERNAME and PORTFOLIO_ADMIN_PASSWORD to bootstrap the administrator account.' }, 503);
      return send({ configured: Boolean(account), uploadMode: isVercelRuntime() ? 'blob' : 'local' });
    }
    if (request.method === 'GET' && action === 'session') {
      const account = await readAccount();
      const session = await getSession(request, account);
      return session ? send({ csrf: session.csrf }) : send({ error: 'Please sign in.' }, 401);
    }
    if (request.method === 'POST' && action === 'setup') {
      if (!sameOrigin(request, isVercelRuntime())) return send({ error: 'Invalid request origin.' }, 403);
      if (isVercelRuntime()) return send({ error: 'Admin registration is disabled on Vercel. Configure the bootstrap credentials in the deployment environment.' }, 403);
      if (await readAccount()) return send({ error: 'An administrator account already exists.' }, 409);
      const body = await readJson(request);
      if (!body || !validCredentials(body.username, body.password)) return send({ error: 'Use a 3–50 character username and a password of 12–128 characters.' }, 400);
      if (!await createAccount(body.username, body.password)) return send({ error: 'An administrator account already exists.' }, 409);
      return await startSession(await readAccount());
    }
    if (request.method === 'POST' && ['forgot-password', 'reset-password'].includes(action)) {
      if (!sameOrigin(request, isVercelRuntime())) return send({ error: 'Invalid request origin.' }, 403);
      const remoteAddress = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
      const clientHash = crypto.createHash('sha256').update(`reset:${remoteAddress}`).digest('hex');
      if (await loginIsBlocked(clientHash)) return send({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
      const body = await readJson(request);
      await recordLoginFailure(clientHash);
      if (action === 'forgot-password') {
        const result = await requestReset(body?.username);
        return send({ ok: true, ...(result.wait ? { message: 'A code was sent recently. Wait a minute before requesting another.' } : {}) });
      }
      const failure = await confirmReset(body?.username, body?.code, body?.newPassword);
      if (failure) return send({ error: failure }, 400);
      await clearLoginFailures(clientHash);
      return send({ ok: true });
    }
    if (request.method === 'POST' && action === 'login') {
      if (!sameOrigin(request, isVercelRuntime())) return send({ error: 'Invalid request origin.' }, 403);
      const remoteAddress = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
      const clientHash = crypto.createHash('sha256').update(remoteAddress).digest('hex');
      if (await loginIsBlocked(clientHash)) return send({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
      const body = await readJson(request);
      const account = await readAccount();
      if (!account && isVercelRuntime()) return send({ error: 'Administrator account is not configured. Set its bootstrap credentials in the deployment environment.' }, 503);
      if (!account || !body || body.username !== account.username || !await verifyPassword(account, body.password)) {
        await recordLoginFailure(clientHash);
        return send({ error: 'Incorrect username or password.' }, 401);
      }
      const currentAccount = await readAccount();
      if (!currentAccount || currentAccount.hash !== account.hash || currentAccount.salt !== account.salt) return send({ error: 'Account changed. Please sign in again.' }, 401);
      await clearLoginFailures(clientHash);
      return await startSession(currentAccount);
    }
    if ((request.method === 'PUT' && action === 'content') ||
        (request.method === 'POST' && ['logout', 'upload', 'password'].includes(action))) {
      const account = await readAccount();
      const session = await getSession(request, account);
      if (!session) return send({ error: 'Please sign in.' }, 401);
      if (!sameOrigin(request, isVercelRuntime()) || !safeEqual(request.headers.get('x-csrf-token'), session.csrf)) return send({ error: 'Invalid request.' }, 403);
      if (action === 'logout') {
        await revokeSession(session);
        const response = send({ ok: true });
        response.cookies.set('portfolio_session', '', { httpOnly: true, secure: isVercelRuntime(), sameSite: 'strict', path: '/', maxAge: 0 });
        return response;
      }
      if (action === 'upload') {
        if (isVercelRuntime()) {
          if (!process.env.BLOB_READ_WRITE_TOKEN) {
            const error = new Error('Set BLOB_READ_WRITE_TOKEN to enable persistent uploads on Vercel.');
            error.status = 503;
            throw error;
          }
          const body = await readJson(request);
          const result = await handleUpload({
            body,
            request,
            onBeforeGenerateToken: async (pathname, clientPayload) => {
              if (!sameOrigin(request, isVercelRuntime())) {
                const error = new Error('Invalid request origin.');
                error.status = 403;
                throw error;
              }
              const uploadSession = await getSession(request, account);
              if (!uploadSession) {
                const error = new Error('Please sign in.');
                error.status = 401;
                throw error;
              }
              if (!safeEqual(request.headers.get('x-csrf-token'), uploadSession.csrf)) {
                const error = new Error('Invalid request.');
                error.status = 403;
                throw error;
              }
              if (!Object.hasOwn(mediaTypesByKind, clientPayload)) {
                const error = new Error('Invalid upload type.');
                error.status = 400;
                throw error;
              }
              const extension = pathname.split('.').pop();
              if (!mediaTypesByKind[clientPayload][extension] ||
                  !new RegExp(`^[a-f0-9]{64}\\.(?:${Object.keys(mediaTypesByKind[clientPayload]).join('|')})$`).test(pathname)) {
                const error = new Error('Invalid upload path.');
                error.status = 400;
                throw error;
              }
              return {
                allowedContentTypes: [mediaTypesByKind[clientPayload][extension]],
                maximumSizeInBytes: limits[clientPayload],
                addRandomSuffix: false
              };
            }
          });
          return send(result);
        }
        const kind = request.headers.get('x-upload-kind');
        if (!Object.hasOwn(limits, kind)) return send({ error: 'Invalid upload type.' }, 400);
        const buffer = await readBody(request, limits[kind]);
        const extension = detectMedia(buffer, kind);
        if (!extension) return send({ error: 'Unsupported or invalid file. Use JPG, PNG, WebP, MP4, WebM, or PDF as appropriate.' }, 400);
        return send({ url: await saveMedia(buffer, extension) });
      }
      if (action === 'password') {
        const body = await readJson(request);
        if (!await verifyPassword(account, body?.currentPassword)) return send({ error: 'Current password is incorrect.' }, 401);
        if (!validCredentials(account.username, body.newPassword)) return send({ error: 'New password must contain 12–128 characters.' }, 400);
        const replacement = await changePassword(account, body.newPassword);
        return await startSession(replacement);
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
