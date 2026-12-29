import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import { EnvService } from '../config/env/index.js';
import * as schema from './schema/index.js';

export type AppDatabase = NodePgDatabase<typeof schema>;
export type DbTransaction = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];

/**
 * Provides the shared PostgreSQL connection pool, Drizzle ORM client,
 * transaction helper, and health check for the service.
 */
@Injectable()
export class DbService implements OnModuleDestroy {
  private readonly logger = new Logger(DbService.name);
  readonly pool: pg.Pool;
  readonly db: AppDatabase;

  constructor(private readonly envService: EnvService) {
    const connectionString = this.envService.get('DATABASE_URL');
    this.pool = new pg.Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    this.pool.on('error', (error) => {
      this.logger.error('Unexpected PostgreSQL pool error', error);
    });

    this.db = drizzle(this.pool, { schema });
  }

  /** Verifies database connectivity with a lightweight query. */
  async ping(): Promise<void> {
    await this.db.execute(sql`SELECT 1`);
  }

  /** Runs a callback inside a PostgreSQL transaction. */
  async transaction<T>(fn: (tx: DbTransaction) => Promise<T>): Promise<T> {
    return this.db.transaction(fn);
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
