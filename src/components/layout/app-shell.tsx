'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, LogOut, Menu, Shield, UserCircle, Users, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { Can, useSession } from '@/lib/rbac/session-context';
import { PERMISSIONS } from '@/lib/rbac/permissions';
import { fetchJson } from '@/lib/query/utils';
import { toast } from 'sonner';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/profile', label: 'Profile', icon: UserCircle },
];

const adminItems = [
  {
    href: '/admin/users',
    label: 'Users',
    icon: Users,
    permission: PERMISSIONS.USERS_READ,
  },
  {
    href: '/admin/roles',
    label: 'Roles',
    icon: Shield,
    permission: PERMISSIONS.ROLES_READ,
  },
  {
    href: '/admin/permissions',
    label: 'Permissions',
    icon: KeyRound,
    permission: PERMISSIONS.PERMISSIONS_READ,
  },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 p-4">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={cn(
            'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent',
            pathname === item.href && 'bg-accent font-medium',
          )}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </Link>
      ))}
      <Can
        permission={[PERMISSIONS.USERS_READ, PERMISSIONS.ROLES_READ, PERMISSIONS.PERMISSIONS_READ]}
        mode="any"
      >
        <div className="mt-4 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Administration
        </div>
        {adminItems.map((item) => (
          <Can key={item.href} permission={item.permission}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent',
                pathname.startsWith(item.href) && 'bg-accent font-medium',
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          </Can>
        ))}
      </Can>
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useSession();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function logout() {
    try {
      await fetchJson('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      toast.error('Logout failed');
    }
  }

  return (
    <div className="flex min-h-full">
      <aside className="hidden w-64 shrink-0 border-r bg-card md:flex md:flex-col">
        <div className="flex h-16 items-center px-6 font-semibold">RBAC Admin</div>
        <Separator />
        <NavLinks />
        <div className="border-t p-4">
          <div className="mb-3 truncate text-sm">
            <div className="font-medium">{session?.email}</div>
            <div className="text-muted-foreground">{session?.roles.join(', ')}</div>
          </div>
          <Button variant="outline" className="w-full" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </Button>
        </div>
      </aside>
      <div className="flex min-h-full flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b px-4 md:hidden">
          <div className="flex items-center gap-2">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger
                render={<Button variant="outline" size="icon" aria-label="Open navigation menu" />}
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="flex w-64 flex-col p-0">
                <SheetHeader>
                  <SheetTitle>RBAC Admin</SheetTitle>
                </SheetHeader>
                <Separator />
                <NavLinks onNavigate={() => setMobileNavOpen(false)} />
                <div className="border-t p-4">
                  <div className="mb-3 truncate text-sm">
                    <div className="font-medium">{session?.email}</div>
                    <div className="text-muted-foreground">{session?.roles.join(', ')}</div>
                  </div>
                  <Button variant="outline" className="w-full" onClick={logout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <span className="font-semibold">RBAC Admin</span>
          </div>
          <Button variant="outline" size="sm" onClick={logout}>
            Log out
          </Button>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
