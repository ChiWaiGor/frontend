'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, Link2, Unlink } from 'lucide-react';
import { PageHeader } from '@/components/layout/app-shell';
import { Can } from '@/lib/rbac/session-context';
import { PERMISSIONS } from '@/lib/rbac/permissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { friendlyErrorMessage } from '@/lib/api/errors';
import {
  useAttachPermission,
  useCreateRole,
  useDeleteRole,
  useDetachPermission,
  usePermissionsCatalog,
  useRoles,
  useUpdateRole,
  useAssignRole,
  useUnassignRole,
  useUsers,
} from '@/lib/query/hooks';
import { createRoleSchema, type RoleFormInput } from '@/lib/validation/auth';
import type { Role } from '@/lib/api/types';

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export default function AdminRolesPage() {
  const { data: roles, isLoading } = useRoles();
  const { data: permissions } = usePermissionsCatalog();
  const createRole = useCreateRole();
  const deleteRole = useDeleteRole();
  const attachPermission = useAttachPermission();
  const detachPermission = useDetachPermission();
  const assignRole = useAssignRole();
  const unassignRole = useUnassignRole();

  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<Role | null>(null);
  const [assignOpen, setAssignOpen] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const updateRole = useUpdateRole(editRole?.id ?? '');

  const [permissionToAttach, setPermissionToAttach] = useState('');
  const [assignForm, setAssignForm] = useState({ userId: '', roleId: '' });
  const [userSearch, setUserSearch] = useState('');
  const debouncedUserSearch = useDebouncedValue(userSearch, 350);
  const {
    data: usersData,
    isFetching: usersFetching,
    isError: usersError,
    error: usersQueryError,
  } = useUsers(
    {
      page: 1,
      limit: 20,
      search: debouncedUserSearch || undefined,
    },
    { enabled: Boolean(assignOpen) },
  );
  const selectedAssignUser = usersData?.data.find((user) => user.id === assignForm.userId);
  const selectedUserHasRole = Boolean(
    assignOpen && selectedAssignUser?.roles.includes(assignOpen.name),
  );
  const assignActionPending = assignRole.isPending || unassignRole.isPending;

  const createForm = useForm<RoleFormInput>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: { name: '', description: '' },
  });

  const editForm = useForm<RoleFormInput>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: { name: '', description: '' },
  });

  function openCreate() {
    createForm.reset({ name: '', description: '' });
    setCreateOpen(true);
  }

  function openEdit(role: Role) {
    editForm.reset({ name: role.name, description: role.description ?? '' });
    setEditRole(role);
  }

  function openAssign(role: Role) {
    setAssignForm({ userId: '', roleId: role.id });
    setUserSearch('');
    setAssignOpen(role);
  }

  async function submitCreate(values: RoleFormInput) {
    try {
      await createRole.mutateAsync({
        name: values.name,
        description: values.description || undefined,
      });
      setCreateOpen(false);
    } catch {
      // handled by the mutation's onError toast; keep the dialog open
    }
  }

  async function submitEdit(values: RoleFormInput) {
    if (!editRole) return;
    try {
      await updateRole.mutateAsync({
        name: values.name,
        description: values.description || undefined,
      });
      setEditRole(null);
    } catch {
      // handled by the mutation's onError toast; keep the dialog open
    }
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteRole.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles"
        description="Create roles and manage permission assignments."
        actions={
          <Can permission={PERMISSIONS.ROLES_MANAGE}>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create role
            </Button>
          </Can>
        }
      />

      {isLoading ? (
        <div className="grid gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-40 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4">
          {(roles ?? []).map((role) => (
            <Card key={role.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {role.name}
                    {role.isSystem ? <Badge variant="secondary">System</Badge> : null}
                  </CardTitle>
                  {role.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>
                  ) : null}
                </div>
                <Can permission={PERMISSIONS.ROLES_MANAGE}>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openAssign(role)}>
                      Assign user
                    </Button>
                    {!role.isSystem ? (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit role ${role.name}`}
                          onClick={() => openEdit(role)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete role ${role.name}`}
                          onClick={() => setDeleteTarget(role)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </Can>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {role.permissions.map((permission) => (
                    <Badge key={permission} variant="outline" className="gap-1">
                      {permission}
                      <Can permission={PERMISSIONS.ROLES_MANAGE}>
                        {!role.isSystem ? (
                          <button
                            type="button"
                            className="ml-1"
                            aria-label={`Detach permission ${permission} from ${role.name}`}
                            onClick={() =>
                              detachPermission.mutate({
                                roleId: role.id,
                                permissionId:
                                  permissions?.find((p) => p.action === permission)?.id ?? '',
                              })
                            }
                          >
                            <Unlink className="h-3 w-3" />
                          </button>
                        ) : null}
                      </Can>
                    </Badge>
                  ))}
                </div>
                <Can permission={PERMISSIONS.ROLES_MANAGE}>
                  {!role.isSystem ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="space-y-2">
                        <Label>Attach permission</Label>
                        <Select
                          value={permissionToAttach}
                          onValueChange={(v) => v && setPermissionToAttach(v)}
                        >
                          <SelectTrigger className="w-[220px]">
                            <SelectValue placeholder="Select permission" />
                          </SelectTrigger>
                          <SelectContent>
                            {(permissions ?? [])
                              .filter((p) => !role.permissions.includes(p.action))
                              .map((permission) => (
                                <SelectItem key={permission.id} value={permission.id}>
                                  {permission.action}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (!permissionToAttach) return;
                          attachPermission.mutate({
                            roleId: role.id,
                            permissionId: permissionToAttach,
                          });
                          setPermissionToAttach('');
                        }}
                      >
                        <Link2 className="mr-2 h-4 w-4" />
                        Attach
                      </Button>
                    </div>
                  ) : null}
                </Can>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create role</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(submitCreate)}>
            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="create-role-name">Name</Label>
                <Input id="create-role-name" {...createForm.register('name')} />
                {createForm.formState.errors.name ? (
                  <p className="text-sm text-destructive">
                    {createForm.formState.errors.name.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-role-description">Description</Label>
                <Input id="create-role-description" {...createForm.register('description')} />
                {createForm.formState.errors.description ? (
                  <p className="text-sm text-destructive">
                    {createForm.formState.errors.description.message}
                  </p>
                ) : null}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createRole.isPending}>
                {createRole.isPending ? 'Creating…' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editRole)} onOpenChange={(open) => !open && setEditRole(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit role</DialogTitle>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(submitEdit)}>
            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="edit-role-name">Name</Label>
                <Input id="edit-role-name" {...editForm.register('name')} />
                {editForm.formState.errors.name ? (
                  <p className="text-sm text-destructive">
                    {editForm.formState.errors.name.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role-description">Description</Label>
                <Input id="edit-role-description" {...editForm.register('description')} />
                {editForm.formState.errors.description ? (
                  <p className="text-sm text-destructive">
                    {editForm.formState.errors.description.message}
                  </p>
                ) : null}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditRole(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateRole.isPending}>
                {updateRole.isPending ? 'Saving…' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(assignOpen)} onOpenChange={(open) => !open && setAssignOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Role assignment: {assignOpen?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="assign-user-search">Search users</Label>
              <Input
                id="assign-user-search"
                placeholder="Search by email"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setAssignForm((form) => ({ ...form, userId: '' }));
                }}
              />
              <p className="text-xs text-muted-foreground">
                Matches email addresses only (for example, admin@example.com).
              </p>
            </div>
            <div className="space-y-2">
              <Label>User</Label>
              <Select
                value={assignForm.userId}
                onValueChange={(v) => v && setAssignForm({ ...assignForm, userId: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      usersFetching
                        ? 'Loading…'
                        : usersError
                          ? 'Failed to load users'
                          : (usersData?.data.length ?? 0) === 0
                            ? 'No users found'
                            : 'Select user'
                    }
                  >
                    {(value) => {
                      if (!value) return null;
                      const user =
                        selectedAssignUser?.id === value
                          ? selectedAssignUser
                          : usersData?.data.find((entry) => entry.id === value);
                      return user?.email ?? String(value);
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(usersData?.data ?? []).map((user) => {
                    const hasRole = Boolean(assignOpen && user.roles.includes(assignOpen.name));
                    return (
                      <SelectItem key={user.id} value={user.id} label={user.email}>
                        <span className="flex w-full items-center justify-between gap-2">
                          <span>{user.email}</span>
                          <Badge variant={hasRole ? 'secondary' : 'outline'}>
                            {hasRole ? 'Assigned' : 'Not assigned'}
                          </Badge>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {usersError ? (
                <p className="text-xs text-destructive">
                  {friendlyErrorMessage(usersQueryError, 'Failed to load users.')}
                </p>
              ) : null}
              {!usersError && !usersFetching && (usersData?.data.length ?? 0) === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {debouncedUserSearch
                    ? `No users match “${debouncedUserSearch}”. Try a different email fragment.`
                    : 'No users found.'}
                </p>
              ) : null}
              {selectedAssignUser ? (
                <p className="text-xs text-muted-foreground">
                  {selectedUserHasRole
                    ? `${selectedAssignUser.email} already has this role.`
                    : `${selectedAssignUser.email} does not have this role.`}
                </p>
              ) : null}
              {usersData && usersData.meta.total > usersData.data.length ? (
                <p className="text-xs text-muted-foreground">
                  Showing first {usersData.data.length} of {usersData.meta.total} matches. Refine
                  the search to narrow results.
                </p>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssignOpen(null)}>
              Cancel
            </Button>
            <Button
              variant={selectedUserHasRole ? 'outline' : 'default'}
              disabled={!assignForm.userId || assignActionPending}
              onClick={async () => {
                if (!assignForm.userId || !assignForm.roleId) return;
                try {
                  if (selectedUserHasRole) {
                    await unassignRole.mutateAsync({
                      userId: assignForm.userId,
                      roleId: assignForm.roleId,
                    });
                  } else {
                    await assignRole.mutateAsync({
                      userId: assignForm.userId,
                      roleId: assignForm.roleId,
                    });
                  }
                  setAssignOpen(null);
                } catch {
                  // handled by the mutation's onError toast; keep the dialog open
                }
              }}
            >
              {assignActionPending
                ? 'Saving…'
                : selectedUserHasRole
                  ? 'Remove role'
                  : 'Assign role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete role"
        description={`This will delete the role "${deleteTarget?.name ?? ''}". This action cannot be undone.`}
        pending={deleteRole.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
