export const ADMIN_ROLE = {
  SUPER_ADMIN: 'Super Admin',
  LEGAL_ADMINISTRATOR: 'Legal Administrator',
  SUPPORT_OPERATIONS: 'Support / Operations',
  ORGANIZATION_ADMIN: 'Organization Admin',
  READ_ONLY_AUDITOR: 'Read-only Auditor',
} as const;

export const ADMIN_ROLES = [
  ADMIN_ROLE.SUPER_ADMIN,
  ADMIN_ROLE.LEGAL_ADMINISTRATOR,
  ADMIN_ROLE.SUPPORT_OPERATIONS,
  ADMIN_ROLE.ORGANIZATION_ADMIN,
  ADMIN_ROLE.READ_ONLY_AUDITOR,
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ADMIN_USER_STATUS = {
  INVITED: 'INVITED',
  ACTIVE: 'ACTIVE',
  DISABLED: 'DISABLED',
} as const;

export const ADMIN_USER_STATUSES = [
  ADMIN_USER_STATUS.INVITED,
  ADMIN_USER_STATUS.ACTIVE,
  ADMIN_USER_STATUS.DISABLED,
] as const;

export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];
