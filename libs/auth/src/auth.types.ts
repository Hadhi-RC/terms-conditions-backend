import type { AdminRole } from '../../core/src/db/index.js';

export interface JwtAccessPayload {
  sub: number;
  email: string;
  role: AdminRole;
  mustChangePassword: boolean;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  mustChangePassword: boolean;
  tenantIds: string[];
  defaultTenantId: string | null;
}
