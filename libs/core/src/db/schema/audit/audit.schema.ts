import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { tenants } from '../tenants/tenants.schema.js';
import { adminUsers } from '../users/users.schema.js';

export const auditLog = pgTable(
  'audit_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    tenantId: varchar('tenant_id', { length: 26 }).references(() => tenants.id),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
    actorId: bigint('actor_id', { mode: 'number' }).references(() => adminUsers.id),
    actorLabel: text('actor_label').notNull(),
    eventType: text('event_type').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    previousState: jsonb('previous_state').$type<Record<string, unknown> | null>(),
    newState: jsonb('new_state').$type<Record<string, unknown> | null>(),
    reference: jsonb('reference').$type<Record<string, unknown> | null>(),
  },
  (t) => [index('audit_log_occurred_idx').on(sql`${t.occurredAt} DESC`)],
);
