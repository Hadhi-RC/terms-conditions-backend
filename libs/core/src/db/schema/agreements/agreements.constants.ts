export const ACCEPTANCE_TYPES = ['contractual', 'privacy_ack', 'optional', 'info'] as const;

export type AcceptanceType = (typeof ACCEPTANCE_TYPES)[number];

export const AGREEMENT_VERSION_STATUSES = [
  'DRAFT',
  'IN_LEGAL_REVIEW',
  'APPROVED',
  'SCHEDULED',
  'PUBLISHED',
  'SUPERSEDED',
] as const;

export type AgreementVersionStatus = (typeof AGREEMENT_VERSION_STATUSES)[number];

export const DEFAULT_AGREEMENT_LANGUAGE = 'en-US';
export const DEFAULT_AGREEMENT_FORMAT = 'RICH_TEXT';
export const DEFAULT_SCREEN_VERSION = 'ASV-1.0';
