import fs from 'node:fs/promises';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { loadContentTables, saveContentTables } from '../lib/content-sql.mjs';
import { consultancyDefaults } from '../lib/consultancy-defaults.js';

const mediaTypes = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf' };

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL before seeding the database.');
}

const sql = neon(process.env.DATABASE_URL);
const read = async (file) => {
  try {
    return JSON.parse(await fs.readFile(new URL(`../data/${file}`, import.meta.url), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};

const content = await read('portfolio.json');
const legacy = await sql`SELECT content FROM portfolio_content WHERE id = 1`.catch(() => []);
const source = legacy[0]?.content || content;
if (source && !(await loadContentTables(sql))) {
  await saveContentTables(sql, { ...consultancyDefaults, ...source });
  console.log(`Portfolio content imported into tables from ${legacy[0] ? 'portfolio_content' : 'data/portfolio.json'}.`);
} else {
  console.log('Portfolio content already in database (kept).');
}

const account = await read('admin.json');
if (account) {
  await sql`INSERT INTO admin_account (id, username, salt, hash)
    VALUES (1, ${account.username}, ${account.salt}, ${account.hash})
    ON CONFLICT (id) DO NOTHING`;
  console.log('Admin account imported (existing database account is kept).');
}

// Import existing local uploads into media_files table (as URL references for Cloudinary migration)
const uploadsDir = path.join(process.cwd(), 'data', 'uploads');
try {
  const files = await fs.readdir(uploadsDir);
  let imported = 0;
  for (const file of files) {
    const match = /^([a-f0-9]{64})\.(jpg|png|webp|mp4|webm|pdf)$/.exec(file);
    if (!match) continue;
    const filePath = path.join(uploadsDir, file);
    const stat = await fs.stat(filePath);
    const url = `/media/${match[1]}.${match[2]}`;
    await sql`INSERT INTO media_files (filename, extension, content_type, size_bytes, url, provider)
      VALUES (${match[1]}, ${match[2]}, ${mediaTypes[match[2]]}, ${stat.size}, ${url}, 'local')
      ON CONFLICT (filename) DO NOTHING`;
    imported++;
  }
  if (imported > 0) {
    console.log(`Imported ${imported} existing media file references into media_files table.`);
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
