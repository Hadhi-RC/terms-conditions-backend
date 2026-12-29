import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { tenants } from '../tenants/tenants.schema.js';
import { adminUsers } from '../users/users.schema.js';

export const ACCEPTANCE_TYPES = ['contractual', 'privacy_ack', 'optional', 'info'] as const;

export const AGREEMENT_VERSION_STATUSES = [
  'DRAFT',
  'IN_LEGAL_REVIEW',
  'APPROVED',
  'SCHEDULED',
  'PUBLISHED',
  'SUPERSEDED',
] as const;

export const agreement = pgTable(
  'agreement',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    tenantId: varchar('tenant_id', { length: 26 }).references(() => tenants.id),
    agreementKey: text('agreement_key').notNull().unique(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description'),
    category: text('category').notNull(),
    audience: text('audience'),
    acceptanceType: text('acceptance_type').notNull(),
    orgLevel: boolean('org_level').notNull().default(false),
    acceptanceConfig: jsonb('acceptance_config')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    ownerUserId: bigint('owner_user_id', { mode: 'number' }).references(() => adminUsers.id),
    legalEntity: text('legal_entity'),
    language: text('language').notNull().default('en-US'),
    format: text('format').notNull().default('RICH_TEXT'),
    internalNotes: text('internal_notes'),
    isPublic: boolean('is_public').notNull().default(true),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'agreement_acceptance_type_check',
      sql`${t.acceptanceType} IN ('contractual', 'privacy_ack', 'optional', 'info')`,
    ),
  ],
);

export const agreementVersion = pgTable(
  'agreement_version',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    agreementId: bigint('agreement_id', { mode: 'number' })
      .notNull()
      .references(() => agreement.id),
    versionLabel: text('version_label').notNull(),
    previousVersionLabel: text('previous_version_label'),
    status: text('status').notNull(),
    content: text('content').notNull(),
    acceptanceStatement: text('acceptance_statement'),
    screenVersion: text('screen_version').notNull().default('ASV-1.0'),
    changeSummary: text('change_summary'),
    isMaterial: boolean('is_material').notNull().default(false),
    reacceptanceRequired: boolean('reacceptance_required').notNull().default(false),
    emailNotificationRequired: boolean('email_notification_required').notNull().default(false),
    arbitrationChange: boolean('arbitration_change').notNull().default(false),
    hasArbitrationProvision: boolean('has_arbitration_provision').notNull().default(false),
    effectiveDate: date('effective_date'),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
    acceptanceDeadline: date('acceptance_deadline'),
    createdBy: bigint('created_by', { mode: 'number' }).references(() => adminUsers.id),
    submittedBy: bigint('submitted_by', { mode: 'number' }).references(() => adminUsers.id),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    approvedBy: bigint('approved_by', { mode: 'number' }).references(() => adminUsers.id),
    approvalReference: text('approval_reference'),
    approvalNote: text('approval_note'),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    publishedBy: bigint('published_by', { mode: 'number' }).references(() => adminUsers.id),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    supersededAt: timestamp('superseded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'agreement_version_status_check',
      sql`${t.status} IN ('DRAFT', 'IN_LEGAL_REVIEW', 'APPROVED', 'SCHEDULED', 'PUBLISHED', 'SUPERSEDED')`,
    ),
    unique('agreement_version_agreement_label_uq').on(t.agreementId, t.versionLabel),
    uniqueIndex('one_published_per_agreement')
      .on(t.agreementId)
      .where(sql`${t.status} = 'PUBLISHED'`),
  ],
);
