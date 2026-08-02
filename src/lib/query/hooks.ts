'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AuthMe,
  PaginatedUsers,
  Permission,
  Role,
  Session,
  SuccessResponse,
  User,
} from '@/lib/api/types';
import { isRateLimitError } from '@/lib/api/errors';
import { fetchJson, handleMutationError } from './utils';

export const queryKeys = {
  me: ['auth', 'me'] as const,
  users: (params: { page: number; limit: number; search?: string }) => ['users', params] as const,
  user: (id: string) => ['users', id] as const,
  roles: ['roles'] as const,
  permissions: ['permissions'] as const,
  sessions: ['sessions'] as const,
};

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => fetchJson<AuthMe>('/api/auth/me'),
  });
}

export function useUsers(
  params: { page: number; limit: number; search?: string },
  options?: { enabled?: boolean },
) {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.search) searchParams.set('search', params.search);

  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: () => fetchJson<PaginatedUsers>(`/api/proxy/users?${searchParams}`),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => {
      if (isRateLimitError(error)) return false;
      return failureCount < 1;
    },
  });
}

export function useUser(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.user(id),
    queryFn: () => fetchJson<User>(`/api/proxy/users/${id}`),
    enabled,
  });
}

export function useRoles() {
  return useQuery({
    queryKey: queryKeys.roles,
    queryFn: () => fetchJson<Role[]>('/api/proxy/roles'),
  });
}

export function usePermissionsCatalog() {
  return useQuery({
    queryKey: queryKeys.permissions,
    queryFn: () => fetchJson<Permission[]>('/api/proxy/permissions'),
  });
}

export function useSessions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => fetchJson<{ sessions: Session[] }>('/api/proxy/auth/sessions'),
    enabled,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; password: string; roleNames?: string[] }) =>
      fetchJson<User>('/api/proxy/users', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => handleMutationError(error),
  });
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      email?: string;
      password?: string;
      status?: 'ACTIVE' | 'INACTIVE' | 'LOCKED';
    }) =>
      fetchJson<User>(`/api/proxy/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.user(id) });
    },
    onError: (error) => handleMutationError(error),
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<SuccessResponse>(`/api/proxy/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => handleMutationError(error),
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      fetchJson<Role>('/api/proxy/roles', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
    onError: (error) => handleMutationError(error),
  });
}

export function useUpdateRole(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name?: string; description?: string }) =>
      fetchJson<Role>(`/api/proxy/roles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
    onError: (error) => handleMutationError(error),
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<SuccessResponse>(`/api/proxy/roles/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
    onError: (error) => handleMutationError(error),
  });
}

export function useAssignRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { userId: string; roleId: string }) =>
      fetchJson<SuccessResponse>('/api/proxy/roles/assign', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => handleMutationError(error),
  });
}

export function useUnassignRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { userId: string; roleId: string }) =>
      fetchJson<SuccessResponse>('/api/proxy/roles/unassign', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => handleMutationError(error),
  });
}

export function useAttachPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { roleId: string; permissionId: string }) =>
      fetchJson<SuccessResponse>('/api/proxy/roles/permissions/attach', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
    onError: (error) => handleMutationError(error),
  });
}

export function useDetachPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { roleId: string; permissionId: string }) =>
      fetchJson<SuccessResponse>('/api/proxy/roles/permissions/detach', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
    onError: (error) => handleMutationError(error),
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) =>
      fetchJson<SuccessResponse>(`/api/proxy/auth/sessions/${sessionId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.sessions }),
    onError: (error) => handleMutationError(error),
  });
}

export function useRevokeAllSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (exceptCurrent: boolean) =>
      fetchJson<{ success: boolean; revokedCount: number }>('/api/proxy/auth/sessions/revoke-all', {
        method: 'POST',
        body: JSON.stringify({ exceptCurrent }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.sessions }),
    onError: (error) => handleMutationError(error),
  });
}
