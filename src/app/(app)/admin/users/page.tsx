'use client';

import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/app-shell';
import { Can } from '@/lib/rbac/session-context';
import { PERMISSIONS } from '@/lib/rbac/permissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import {
  useAssignRole,
  useCreateUser,
  useDeleteUser,
  useRoles,
  useUnassignRole,
  useUpdateUser,
  useUsers,
} from '@/lib/query/hooks';
import {
  createUserFormSchema,
  updateUserFormSchema,
  type CreateUserFormInput,
  type UpdateUserFormInput,
} from '@/lib/validation/auth';
import type { User } from '@/lib/api/types';

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const query = useMemo(() => ({ page, limit: 10, search: search || undefined }), [page, search]);
  const { data, isLoading, isError } = useUsers(query);
  const { data: roles } = useRoles();
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();
  const updateUser = useUpdateUser(editUser?.id ?? '');
  const assignRole = useAssignRole();
  const unassignRole = useUnassignRole();

  const createForm = useForm<CreateUserFormInput>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { email: '', password: '', roleName: 'user' },
  });

  const editForm = useForm<UpdateUserFormInput>({
    resolver: zodResolver(updateUserFormSchema),
    defaultValues: { email: '', password: '', status: 'ACTIVE', roleName: 'user' },
  });

  const createRoleName = useWatch({ control: createForm.control, name: 'roleName' });
  const editStatus = useWatch({ control: editForm.control, name: 'status' });
  const editRoleName = useWatch({ control: editForm.control, name: 'roleName' });

  function openCreate() {
    createForm.reset({ email: '', password: '', roleName: 'user' });
    setCreateOpen(true);
  }

  function openEdit(user: User) {
    editForm.reset({
      email: user.email,
      password: '',
      status: user.status,
      roleName: user.roles[0] ?? 'user',
    });
    setEditUser(user);
  }

  async function submitCreate(values: CreateUserFormInput) {
    try {
      await createUser.mutateAsync({
        email: values.email,
        password: values.password,
        roleNames: [values.roleName],
      });
      setCreateOpen(false);
    } catch {
      // handled by the mutation's onError toast; keep the dialog open
    }
  }

  async function submitEdit(values: UpdateUserFormInput) {
    if (!editUser) return;
    try {
      const patch: { email?: string; password?: string; status?: User['status'] } = {};
      if (values.email !== editUser.email) patch.email = values.email;
      if (values.password) patch.password = values.password;
      if (values.status !== editUser.status) patch.status = values.status;
      if (Object.keys(patch).length > 0) {
        await updateUser.mutateAsync(patch);
      }

      const currentRole = editUser.roles[0] ?? null;
      if (values.roleName !== currentRole) {
        const newRole = roles?.find((role) => role.name === values.roleName);
        const oldRole = currentRole ? roles?.find((role) => role.name === currentRole) : undefined;
        if (newRole) {
          await assignRole.mutateAsync({ userId: editUser.id, roleId: newRole.id });
        }
        if (oldRole) {
          await unassignRole.mutateAsync({ userId: editUser.id, roleId: oldRole.id });
        }
      }

      setEditUser(null);
    } catch {
      // handled by the mutation's onError toast; keep the dialog open
    }
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteUser.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  }

  const editSubmitting = updateUser.isPending || assignRole.isPending || unassignRole.isPending;

  return (
    <div>
      <PageHeader
        title="Users"
        description="Manage user accounts and access."
        actions={
          <Can permission={PERMISSIONS.USERS_WRITE}>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create user
            </Button>
          </Can>
        }
      />

      <div className="mb-4 flex gap-2">
        <Input
          placeholder="Search by email"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              setPage(1);
              setSearch(searchInput);
            }
          }}
          className="max-w-sm"
        />
        <Button
          variant="outline"
          onClick={() => {
            setPage(1);
            setSearch(searchInput);
          }}
        >
          Search
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">Failed to load users.</p>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                data?.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.status}</Badge>
                    </TableCell>
                    <TableCell>{user.roles.join(', ')}</TableCell>
                    <TableCell>{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <Can permission={PERMISSIONS.USERS_WRITE}>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${user.email}`}
                          onClick={() => openEdit(user)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </Can>
                      <Can permission={PERMISSIONS.USERS_DELETE}>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${user.email}`}
                          onClick={() => setDeleteTarget(user)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </Can>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {data?.meta.page} of {data?.meta.totalPages} ({data?.meta.total} total)
            </p>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={page >= (data?.meta.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create user</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(submitCreate)}>
            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="create-email">Email</Label>
                <Input id="create-email" type="email" {...createForm.register('email')} />
                {createForm.formState.errors.email ? (
                  <p className="text-sm text-destructive">
                    {createForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-password">Password</Label>
                <Input id="create-password" type="password" {...createForm.register('password')} />
                {createForm.formState.errors.password ? (
                  <p className="text-sm text-destructive">
                    {createForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={createRoleName}
                  onValueChange={(v) =>
                    v && createForm.setValue('roleName', v, { shouldValidate: true })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(roles ?? []).map((role) => (
                      <SelectItem key={role.id} value={role.name}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {createForm.formState.errors.roleName ? (
                  <p className="text-sm text-destructive">
                    {createForm.formState.errors.roleName.message}
                  </p>
                ) : null}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? 'Creating…' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editUser)} onOpenChange={(open) => !open && setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(submitEdit)}>
            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input id="edit-email" type="email" {...editForm.register('email')} />
                {editForm.formState.errors.email ? (
                  <p className="text-sm text-destructive">
                    {editForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-password">New password (optional)</Label>
                <Input id="edit-password" type="password" {...editForm.register('password')} />
                {editForm.formState.errors.password ? (
                  <p className="text-sm text-destructive">
                    {editForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={editStatus}
                  onValueChange={(v) =>
                    v && editForm.setValue('status', v as User['status'], { shouldValidate: true })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                    <SelectItem value="LOCKED">LOCKED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={editRoleName}
                  onValueChange={(v) =>
                    v && editForm.setValue('roleName', v, { shouldValidate: true })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(roles ?? []).map((role) => (
                      <SelectItem key={role.id} value={role.name}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {editForm.formState.errors.roleName ? (
                  <p className="text-sm text-destructive">
                    {editForm.formState.errors.roleName.message}
                  </p>
                ) : null}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditUser(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={editSubmitting}>
                {editSubmitting ? 'Saving…' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete user"
        description={`This will delete ${deleteTarget?.email ?? 'this user'}. This action cannot be undone.`}
        pending={deleteUser.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
