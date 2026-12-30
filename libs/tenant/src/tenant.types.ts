import type { AuthenticatedUser } from '../../auth/src/index.js';

export type TenantActor = AuthenticatedUser;

export interface CreateTenantInput {
  accountId: string;
  name: string;
  legalName?: string;
  type?: string;
  address?: string;
  logoPath?: string;
  description?: string;
}

export interface UpdateTenantInput {
  name?: string;
  legalName?: string;
  type?: string;
  address?: string;
  logoPath?: string;
  description?: string;
  isActive?: boolean;
}

export interface TenantListQuery {
  search: string;
  page: number;
}

export interface TenantPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextPage: number | null;
  previousPage: number | null;
}

export interface TenantListResult<T> {
  items: T[];
  pagination: TenantPagination;
}
