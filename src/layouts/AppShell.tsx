import { LayoutDashboard, LogOut, Menu, Target, type LucideIcon } from 'lucide-react';
import { Suspense, useCallback, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useLogout } from '@/features/auth/hooks/useAuthMutations';
import { Button } from '@/shared/components/Button';
import { OfflineBanner } from '@/shared/components/OfflineBanner';
import { PageFallback } from '@/shared/components/PageFallback';
import { MAIN_CONTENT_ID, SkipLink } from '@/shared/components/SkipLink';
import { useRouteFocus } from '@/shared/hooks/useRouteFocus';
import { cn } from '@/shared/utils/cn';
import { MobileNavDrawer } from './MobileNavDrawer';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Goals', to: '/goals', icon: Target },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 text-lg font-semibold text-slate-900">
      <Target className="size-6 text-indigo-600" aria-hidden="true" />
      Habit Tracker
    </div>
  );
}

function UserPanel() {
  const { user } = useAuth();
  const logout = useLogout();

  return (
    <div className="border-t border-slate-200 pt-4">
      <p className="truncate px-3 text-sm font-medium text-slate-900">
        {user?.name ?? user?.email}
      </p>
      {user?.name && <p className="truncate px-3 text-xs text-slate-500">{user.email}</p>}
      <Button
        variant="ghost"
        loading={logout.isPending}
        onClick={() => {
          logout.mutate();
        }}
        className="mt-2 w-full justify-start"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Sign out
      </Button>
    </div>
  );
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  useRouteFocus(mainRef);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <SkipLink />
      <aside className="hidden flex-col justify-between border-r border-slate-200 bg-white p-4 md:flex">
        <div>
          <div className="mb-6 px-3 py-2">
            <Brand />
          </div>
          <nav aria-label="Main navigation">
            <NavLinks />
          </nav>
        </div>
        <UserPanel />
      </aside>

      <div className="flex min-w-0 flex-col">
        <OfflineBanner />
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Brand />
            <button
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => {
                setMenuOpen(true);
              }}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <MobileNavDrawer open={menuOpen} onClose={closeMenu} footer={<UserPanel />}>
          <nav aria-label="Mobile navigation">
            <NavLinks onNavigate={closeMenu} />
          </nav>
        </MobileNavDrawer>

        <main
          ref={mainRef}
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="flex-1 p-4 outline-none sm:p-6 lg:p-8"
        >
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
