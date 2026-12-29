import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const envCandidates = ['.env', '.env.development', '.env.local'];
for (const file of envCandidates) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
  }
}

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL must be set');
}

const sqlPath = path.join(process.cwd(), 'db', 'grants.sql');
const grantsSql = readFileSync(sqlPath, 'utf8');

const pool = new pg.Pool({ connectionString });
try {
  await pool.query(grantsSql);
  console.log('Append-only database grants applied successfully for role "terms_app".');
} finally {
  await pool.end();
}
