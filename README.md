# Terms and Conditions Service

API for managing legal agreements and recording who accepted which version, and when.

## Stack
NestJS, TypeScript (ESM), PostgreSQL, Drizzle ORM, Vitest, Docker

## Setup
1. `pnpm install`
2. Copy `.env.example` to `.env.development` (or `.env.local` / `.env.uat` / `.env.production`) and fill in the values
3. `docker compose --env-file .env.development up -d postgres`
4. `pnpm run start:dev`

Environment validation runs at startup under `libs/core/src/config/env/`. The API fails fast if required values (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`) are missing or invalid, or if `NODE_ENV` / `PORT` is invalid.

## Scripts
- `pnpm run start:local` — watch mode with `NODE_ENV=local`
- `pnpm run start:dev` — watch mode with `NODE_ENV=development`
- `pnpm run start:uat` — runs built app with `NODE_ENV=uat`
- `pnpm run start:prod` — runs built app with `NODE_ENV=production`
- `pnpm run build` — compiles to `dist/apps/terms-api/src/main.js`
- `pnpm run test` — runs Vitest unit tests

## Docker
`docker compose --env-file .env.development up --build`
- PostgreSQL: `127.0.0.1:5432` (override with `POSTGRES_PORT`)
- API: `127.0.0.1:3000` (override with `API_PORT`)

## Docs
See `docs/solution.md` for scope and design.
