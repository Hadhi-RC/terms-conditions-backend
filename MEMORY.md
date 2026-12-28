- Read MEMORY.md before starting any task.
- At the end of a task, suggest updates to MEMORY.md and wait for my approval.

## Current State
- Delivery step 1 completed (setup, Dockerfile, Compose, env config & startup validation).
- Entry point: `apps/terms-api/src/main.ts` → builds to `dist/apps/terms-api/src/main.js` (ESM).
- Env module: `libs/core/src/config/env/` (`env.error.ts`, `env.schema.ts`, `env.service.ts`, `env.module.ts`, `index.ts`, `env.schema.spec.ts`).
- Scripts use `cross-env`: `start:local`, `start:dev`, `start:uat`, `start:prod`.
- Docker Compose ports: Postgres `127.0.0.1:5432`, API `127.0.0.1:3000`.
- README updated to reflect the actual NestJS backend setup.
- Next: Delivery step 2 (PostgreSQL schema, Drizzle config, migrations, seed data).
