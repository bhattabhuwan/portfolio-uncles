import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { mediaDirectory, mediaTypes } from '../../../lib/media';
import { getDatabase } from '../../../lib/database';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { filename } = await params;
  const match = /^([a-f0-9]{64})\.(jpg|png|webp|mp4|webm|pdf)$/.exec(filename);
  if (!match) return new Response('Not found.', { status: 404 });
  try {
    const sql = getDatabase();
    let size;
    let stored;
    const file = path.join(mediaDirectory(), filename);
    if (sql) {
      const rows = await sql`SELECT encode(data, 'hex') AS hex FROM media_files WHERE filename = ${match[1]} AND extension = ${match[2]}`;
      if (!rows.length) return new Response('Not found.', { status: 404 });
      stored = Buffer.from(rows[0].hex, 'hex');
      size = stored.length;
    } else {
      ({ size } = await fs.stat(file));
    }
    const headers = {
      'Content-Type': mediaTypes[match[2]],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
      ...(match[2] === 'pdf' ? { 'Content-Disposition': `attachment; filename="${request.nextUrl.searchParams.has('resource') ? 'resource.pdf' : 'resume.pdf'}"` } : {})
    };
    let start = 0;
    let end = size - 1;
    const range = request.headers.get('range');
    if (range) {
      const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!parts || (!parts[1] && !parts[2])) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      if (!parts[1]) {
        const suffix = Number(parts[2]);
        if (!Number.isSafeInteger(suffix) || suffix <= 0) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
        start = Math.max(size - suffix, 0);
      } else {
        start = Number(parts[1]);
        if (parts[2]) end = Math.min(Number(parts[2]), end);
      }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    }
    headers['Content-Length'] = String(end - start + 1);
    const body = stored ? stored.subarray(start, end + 1) : Readable.toWeb(createReadStream(file, { start, end }));
    return new Response(body, { status: range ? 206 : 200, headers });
  } catch (error) {
    if (error.code === 'ENOENT') return new Response('Not found.', { status: 404 });
    console.error('Media read failed:', error);
    return new Response('Could not read media.', { status: 500 });
  }
}
