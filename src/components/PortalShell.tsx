import { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BarChart3, BookOpen, FileText, LayoutGrid, LogOut, Settings, TrendingUp, UserPlus, Users,
} from 'lucide-react';
import schoolBadge from '@/assets/school-badge.jpeg';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import { cn } from '@/lib/utils';

type NavItem = { to: string; label: string; icon: typeof LayoutGrid; end?: boolean };

const NAV: Record<string, NavItem[]> = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutGrid, end: true },
    { to: '/admin/analytics', label: 'Analytics', icon: TrendingUp },
    { to: '/admin/students', label: 'Students', icon: Users, end: true },
    { to: '/admin/students/new', label: 'Add Student', icon: UserPlus },
    { to: '/admin/teachers', label: 'Teachers', icon: BookOpen },
    { to: '/admin/results', label: 'Results', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
  teacher: [{ to: '/teacher', label: 'Marks Entry', icon: FileText }],
  student: [{ to: '/student', label: 'My Report', icon: FileText }],
};

const ROLE_LABEL: Record<string, string> = { admin: 'Administrator', teacher: 'Teacher', student: 'Student' };

interface PortalShellProps {
  title: string;
  subtitle?: ReactNode;
  backTo?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function PortalShell({ title, subtitle, backTo, actions, children }: PortalShellProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role as string) || 'student';
  const items = NAV[role] ?? [];

  const logout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40 h-16 bg-card border-b shadow-sm print:hidden">
        <div className="h-full px-4 flex items-center justify-between gap-3">
          <Link to={items[0]?.to ?? '/'} className="flex items-center gap-2.5 min-w-0">
            <img src={schoolBadge} alt="Mbogo College School badge" className="h-9 w-9 rounded-full object-cover border" />
            <div className="min-w-0 hidden sm:block">
              <p className="text-sm font-extrabold leading-tight truncate">MBOGO COLLEGE SCHOOL</p>
              <p className="text-[11px] text-muted-foreground leading-tight">Education is Value</p>
            </div>
            <span className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-primary-foreground">
              RESULTS
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden md:flex items-center gap-1.5 rounded-full border bg-muted px-3 py-1.5 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-primary" />
              {ROLE_LABEL[role] ?? role}
            </span>
            <span className="hidden lg:block text-xs text-muted-foreground max-w-[180px] truncate">{user?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg bg-destructive/10 px-3 h-10 text-xs font-bold text-destructive hover:bg-destructive/15"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden md:flex w-60 shrink-0 flex-col border-r bg-card min-h-[calc(100vh-4rem)] sticky top-16 self-start print:hidden">
          <p className="px-5 pt-5 pb-2 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Menu</p>
          <nav className="flex flex-col gap-1 px-3">
            {items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <it.icon className={cn('h-[18px] w-[18px]', isActive && 'text-primary')} />
                    {it.label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto m-3 rounded-xl bg-secondary p-4">
            <p className="text-xs font-bold text-secondary-foreground">Mbogo College School</p>
            <p className="text-[11px] text-muted-foreground mt-1">Student Results Portal</p>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          {/* Mobile nav */}
          {items.length > 1 && (
            <nav className="md:hidden flex gap-2 overflow-x-auto border-b bg-card px-3 py-2 print:hidden">
              {items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold',
                      isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )
                  }
                >
                  <it.icon className="h-4 w-4" /> {it.label}
                </NavLink>
              ))}
            </nav>
          )}

          {/* Page heading */}
          <div className="px-4 sm:px-8 pt-6 pb-2 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-3 min-w-0">
              {backTo && (
                <Link
                  to={backTo}
                  aria-label="Back"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border bg-card hover:bg-muted"
                >
                  <ArrowLeft className="h-5 w-5 text-primary" />
                </Link>
              )}
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">{title}</h1>
                {subtitle && <p className="text-sm text-muted-foreground truncate">{subtitle}</p>}
              </div>
            </div>
            {actions}
          </div>

          <main className="px-4 sm:px-8 py-4 pb-12">{children}</main>
        </div>
      </div>
    </div>
  );
}
