import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL before running the database migration.');
}

const schemaFile = fileURLToPath(new URL('../database/schema.sql', import.meta.url));
const schema = await fs.readFile(schemaFile, 'utf8');
const statements = schema.split(';').map((statement) => statement.trim()).filter(Boolean);
const sql = neon(process.env.DATABASE_URL);

for (const statement of statements) {
  await sql.query(statement);
}

console.log(`Applied ${statements.length} database schema statements.`);
