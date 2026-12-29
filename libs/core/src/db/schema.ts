import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  index,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

export const ADMIN_ROLES = [
  'Super Admin',
  'Legal Administrator',
  'Support / Operations',
  'Organization Admin',
  'Read-only Auditor',
] as const;

export const ADMIN_USER_STATUSES = ['INVITED', 'ACTIVE', 'DISABLED'] as const;

export const ACCEPTANCE_TYPES = ['contractual', 'privacy_ack', 'optional', 'info'] as const;

export const AGREEMENT_VERSION_STATUSES = [
  'DRAFT',
  'IN_LEGAL_REVIEW',
  'APPROVED',
  'SCHEDULED',
  'PUBLISHED',
  'SUPERSEDED',
] as const;

export const ACCEPTANCE_DECISIONS = ['ACCEPTED', 'ACKNOWLEDGED', 'DECLINED'] as const;

// =====================================================================
// 1. TENANTS & USER ACCESS
// =====================================================================

export const tenants = pgTable('tenants', {
  id: varchar('id', { length: 26 }).primaryKey(),
  accountId: varchar('account_id', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  legalName: text('legal_name'),
  type: text('type'),
  address: text('address'),
  logoPath: varchar('logo_path', { length: 500 }),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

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
      sql`${t.role} IN ('Super Admin', 'Legal Administrator', 'Support / Operations', 'Organization Admin', 'Read-only Auditor')`,
    ),
    check('admin_users_status_check', sql`${t.status} IN ('INVITED', 'ACTIVE', 'DISABLED')`),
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

export const refreshToken = pgTable('refresh_token', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' })
    .notNull()
    .references(() => adminUsers.id),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
});

export const inviteToken = pgTable('invite_token', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' })
    .notNull()
    .references(() => adminUsers.id),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// =====================================================================
// 2. AGREEMENT LIBRARY & VERSIONS
// =====================================================================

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

// =====================================================================
// 3. ACCEPTANCE RECORDS (APPEND-ONLY)
// =====================================================================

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
      sql`${t.decision} IN ('ACCEPTED', 'ACKNOWLEDGED', 'DECLINED')`,
    ),
    index('acceptance_record_subject_idx').on(t.subjectId, sql`${t.acceptedAt} DESC`),
    index('acceptance_record_tenant_idx').on(t.tenantId, sql`${t.acceptedAt} DESC`),
  ],
);

// =====================================================================
// 4. AUDIT LOG (APPEND-ONLY)
// =====================================================================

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
