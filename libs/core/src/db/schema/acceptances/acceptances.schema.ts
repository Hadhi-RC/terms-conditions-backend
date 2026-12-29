import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { agreementVersion } from '../agreements/agreements.schema.js';
import { tenants } from '../tenants/tenants.schema.js';
import { ACCEPTANCE_DECISIONS } from './acceptances.constants.js';

export const acceptanceRecord = pgTable(
  'acceptance_record',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    tenantId: varchar('tenant_id', { length: 26 }).references(() => tenants.id),
    subjectId: text('subject_id').notNull(),
    subjectName: text('subject_name'),
    subjectEmail: text('subject_email'),
    subjectRole: text('subject_role'),
    agreementVersionId: bigint('agreement_version_id', { mode: 'number' })
      .notNull()
      .references(() => agreementVersion.id),
    application: text('application').notNull(),
    appVersion: text('app_version'),
    method: text('method').notNull(),
    decision: text('decision').notNull(),
    actionDescription: text('action_description'),
    statementShown: text('statement_shown'),
    screenVersion: text('screen_version'),
    sessionId: text('session_id'),
    ipAddress: text('ip_address'),
    deviceInfo: text('device_info'),
    onBehalfOfOrg: boolean('on_behalf_of_org').notNull().default(false),
    repInfo: jsonb('rep_info').$type<Record<string, unknown> | null>(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'acceptance_record_decision_check',
      sql`${t.decision} IN ${sql.raw(`(${ACCEPTANCE_DECISIONS.map((d) => `'${d}'`).join(', ')})`)}`,
    ),
    index('acceptance_record_subject_idx').on(t.subjectId, sql`${t.acceptedAt} DESC`),
    index('acceptance_record_tenant_idx').on(t.tenantId, sql`${t.acceptedAt} DESC`),
  ],
);
