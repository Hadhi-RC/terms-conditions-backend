import { existsSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';

// Load in lowest-to-highest precedence so .env.local overrides .env.development/.env
const envCandidates = ['.env', '.env.development', '.env.local'];
for (const file of envCandidates) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
  }
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL must be set for Drizzle migrations');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './libs/core/src/db/schema/**/*.schema.ts',
  out: './db/migrations',
  dbCredentials: {
    url,
  },
  strict: true,
  verbose: true,
});
