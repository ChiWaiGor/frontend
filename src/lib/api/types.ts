import type { components } from './schema';

export type ApiError = components['schemas']['ApiErrorDto'];

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';

export interface AuthMe {
  id: string;
  email: string;
  status: UserStatus;
  emailVerified: boolean;
  roles: string[];
  permissions: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface User {
  id: string;
  email: string;
  status: UserStatus;
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedUsers {
  data: User[];
  meta: PaginatedMeta;
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
}

export interface Permission {
  id: string;
  action: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface SuccessResponse {
  success: boolean;
}

export interface RevokeAllSessionsResponse {
  success: boolean;
  revokedCount: number;
}
