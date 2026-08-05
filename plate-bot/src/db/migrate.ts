import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

// Applies src/db/migrations/001_init.sql against the Supabase Postgres
// database directly. Deliberately does NOT import ../config — migrating
// only needs DATABASE_URL, and requiring WhatsApp/Anthropic/etc. secrets
// just to run DDL would be an unrelated blocker.
//
// DATABASE_URL is the raw Postgres connection string from
// Supabase → Project Settings → Database → Connection string (URI).
// It is distinct from SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY, which the
// app uses via the supabase-js client for its own queries.

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is required to run migrations. Get it from Supabase → ' +
        'Project Settings → Database → Connection string, and set it in plate-bot/.env.',
    );
  }

  const sqlPath = path.join(__dirname, 'migrations', '001_init.sql');
  const sql = readFileSync(sqlPath, 'utf8');

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    console.log('Applying 001_init.sql ...');
    await client.query(sql);
    console.log('Migration applied.');
  } finally {
    await client.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exitCode = 1;
});
