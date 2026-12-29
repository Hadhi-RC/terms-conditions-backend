export const ADMIN_ROLES = [
  'Super Admin',
  'Legal Administrator',
  'Support / Operations',
  'Organization Admin',
  'Read-only Auditor',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ADMIN_USER_STATUSES = ['INVITED', 'ACTIVE', 'DISABLED'] as const;

export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];
