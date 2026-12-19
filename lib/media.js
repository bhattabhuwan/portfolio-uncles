import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { dataDirectory } from './portfolio';
import { getDatabase } from './database';

export const limits = { image: 8 * 1024 * 1024, video: 50 * 1024 * 1024, resume: 10 * 1024 * 1024 };
export const mediaTypes = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf' };
export const mediaTypesByKind = {
  image: { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' },
  video: { mp4: 'video/mp4', webm: 'video/webm' },
  resume: { pdf: 'application/pdf' }
};
export const mediaDirectory = () => path.join(dataDirectory(), 'uploads');

export function detectMedia(buffer, kind) {
  if (kind === 'image') {
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  }
  if (kind === 'video') {
    if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') return 'mp4';
    if (buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return 'webm';
  }
  if (kind === 'resume' && buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'pdf';
  return null;
}

export async function saveMedia(buffer, extension) {
  const hash = crypto.randomBytes(32).toString('hex');
  const name = `${hash}.${extension}`;
  const sql = getDatabase();
  if (sql) {
    await sql`INSERT INTO media_files (filename, extension, content_type, size_bytes, data)
      VALUES (${hash}, ${extension}, ${mediaTypes[extension]}, ${buffer.length}, ${'\\x' + buffer.toString('hex')}::bytea)`;
    return `/media/${name}`;
  }
  await fs.mkdir(mediaDirectory(), { recursive: true });
  await fs.writeFile(path.join(mediaDirectory(), name), buffer, { flag: 'wx' });
  return `/media/${name}`;
}
