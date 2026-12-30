import type { AdminRole, AdminUserStatus } from '../../../core/src/db/index.js';

export interface OrganizationAccess {
  id: string;
  name: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminUserStatus;
  tenantIds: string[];
  organizations: OrganizationAccess[];
  createdAt: Date;
}

export interface UserListResult {
  items: UserResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextPage: number | null;
    previousPage: number | null;
  };
}
