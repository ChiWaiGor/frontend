'use client';

import { PageHeader } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissionsCatalog } from '@/lib/query/hooks';

export default function AdminPermissionsPage() {
  const { data, isLoading, isError } = usePermissionsCatalog();

  return (
    <div>
      <PageHeader
        title="Permissions"
        description="Read-only catalog of permissions provisioned by the backend."
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">Failed to load permissions.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Action</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data ?? []).map((permission) => (
              <TableRow key={permission.id}>
                <TableCell>
                  <Badge variant="secondary">{permission.action}</Badge>
                </TableCell>
                <TableCell>{permission.description ?? '—'}</TableCell>
                <TableCell>{new Date(permission.updatedAt).toLocaleDateString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
