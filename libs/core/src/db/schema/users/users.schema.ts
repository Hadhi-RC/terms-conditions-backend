import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  boolean,
  check,
  pgTable,
  primaryKey,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { tenants } from '../tenants/tenants.schema.js';
import { ADMIN_ROLES, ADMIN_USER_STATUSES } from './users.constants.js';

export const adminUsers = pgTable(
  'admin_users',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull(),
    status: text('status').notNull(),
    mustChangePassword: boolean('must_change_password').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'admin_users_role_check',
      sql`${t.role} IN ${sql.raw(`(${ADMIN_ROLES.map((r) => `'${r}'`).join(', ')})`)}`,
    ),
    check(
      'admin_users_status_check',
      sql`${t.status} IN ${sql.raw(`(${ADMIN_USER_STATUSES.map((s) => `'${s}'`).join(', ')})`)}`,
    ),
  ],
);

export const adminUserTenant = pgTable(
  'admin_user_tenant',
  {
    userId: bigint('user_id', { mode: 'number' })
      .notNull()
      .references(() => adminUsers.id),
    tenantId: varchar('tenant_id', { length: 26 })
      .notNull()
      .references(() => tenants.id),
    isDefault: boolean('is_default').notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tenantId] })],
);
