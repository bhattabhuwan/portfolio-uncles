import fs from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';
import { loadContentTables, saveContentTables } from '../lib/content-sql.mjs';
import { consultancyDefaults } from '../lib/consultancy-defaults.js';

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

const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf' };
const uploads = new URL('../data/uploads/', import.meta.url);
let imported = 0;
for (const file of await fs.readdir(uploads).catch(() => [])) {
  const match = /^([a-f0-9]{64})\.(jpg|png|webp|mp4|webm|pdf)$/.exec(file);
  if (!match) continue;
  const data = await fs.readFile(new URL(file, uploads));
  await sql`INSERT INTO media_files (filename, extension, content_type, size_bytes, data)
    VALUES (${match[1]}, ${match[2]}, ${types[match[2]]}, ${data.length}, ${'\\x' + data.toString('hex')}::bytea)
    ON CONFLICT (filename) DO NOTHING`;
  imported++;
}
console.log(`Imported ${imported} uploaded media files.`);

const account = await read('admin.json');
if (account) {
  await sql`INSERT INTO admin_account (id, username, salt, hash)
    VALUES (1, ${account.username}, ${account.salt}, ${account.hash})
    ON CONFLICT (id) DO NOTHING`;
  console.log('Admin account imported (existing database account is kept).');
}
