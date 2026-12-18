import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarClock,
  Fingerprint,
  Camera,
  CalendarOff,
  ClipboardList,
  Award,
  CreditCard,
  FileBadge,
  Bell,
  FileSpreadsheet,
  Briefcase,
  Bot,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  Compass,
  ExternalLink,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { ROLE_LABELS } from '@/config/ycce';
import { cn, getInitials } from '@/lib/utils';
import type { AppRole } from '@/types/database';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: AppRole[];
}

const ALL_ROLES: AppRole[] = ['student', 'parent', 'faculty', 'hod', 'department_admin', 'super_admin'];
const STAFF_ROLES: AppRole[] = ['faculty', 'hod', 'department_admin', 'super_admin'];
const ADMIN_ROLES: AppRole[] = ['hod', 'department_admin', 'super_admin'];

const ERP_NAV: NavItem[] = [
  { to: '/erp', label: 'Dashboard', icon: LayoutDashboard, roles: ALL_ROLES },
  { to: '/erp/attendance', label: 'Smart Attendance', icon: Fingerprint, roles: ['student', 'parent', 'faculty', 'hod', 'department_admin', 'super_admin'] },
  { to: '/erp/evidence', label: 'Selfie Evidence', icon: Camera, roles: STAFF_ROLES },
  { to: '/erp/timetable', label: 'Live Timetable', icon: CalendarClock, roles: ALL_ROLES },
  { to: '/erp/leave-ai', label: 'Leave & AI Schedule', icon: CalendarOff, roles: STAFF_ROLES },
  { to: '/erp/assignments', label: 'Assignments', icon: ClipboardList, roles: ['student', 'parent', 'faculty', 'hod', 'department_admin', 'super_admin'] },
  { to: '/erp/results', label: 'Results & Marks', icon: Award, roles: ALL_ROLES },
  { to: '/erp/fees', label: 'Fees & Receipts', icon: CreditCard, roles: ['student', 'parent', 'department_admin', 'super_admin'] },
  { to: '/erp/certificates', label: 'Certificates', icon: FileBadge, roles: ['student', 'parent', 'hod', 'department_admin', 'super_admin'] },
  { to: '/erp/notices', label: 'Notices & Alerts', icon: Bell, roles: ALL_ROLES },
  { to: '/erp/reports', label: 'Printable Reports', icon: FileSpreadsheet, roles: ALL_ROLES },
  { to: '/erp/placements', label: 'Placements & Career', icon: Briefcase, roles: ['student', 'hod', 'department_admin', 'super_admin'] },
  { to: '/erp/ai-assistant', label: 'AI Assistant', icon: Bot, roles: ALL_ROLES },
  { to: '/erp/admin', label: 'Admin & Audit Logs', icon: ShieldCheck, roles: ADMIN_ROLES },
  { to: '/campus-tour', label: '3D Campus Map', icon: Compass, roles: ALL_ROLES },
  { to: '/erp/settings', label: 'Profile & Setup', icon: Settings, roles: ALL_ROLES },
];

export function ErpLayout({ children }: { children: ReactNode }) {
  const { user, authMode, switchSandboxRole, signOut } = useAuth();
  const { notifications, markAllNotificationsRead, markNotificationRead, toastMessage } = useCampusData();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  if (!user) return null;

  const visibleNav = ERP_NAV.filter((n) => n.roles.includes(user.role));
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <Link to="/" onClick={() => setDrawerOpen(false)}>
          <BrandLogo />
        </Link>
        <button
          type="button"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          {ROLE_LABELS[user.role]} Portal
        </p>
        <nav className="mt-2 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/erp'}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition',
                    isActive
                      ? 'bg-gradient-to-r from-ycce-navy to-ycce-blue text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-ycce-navy'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ycce-navy text-xs font-bold text-white">
            {getInitials(user.full_name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ycce-navy">{user.full_name}</p>
            <p className="truncate text-[11px] text-slate-500">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F8FC]">
      {/* Desktop Sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200/80 bg-white/95 backdrop-blur-xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 h-full w-72 bg-white shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sandbox honesty banner */}
        {authMode === 'local_sandbox' && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 sm:px-6">
            <span>
              <strong>Local Sandbox Preview (Not Live Auth):</strong> Displaying illustrative sample data because{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5">VITE_SUPABASE_PUBLISHABLE_KEY</code> is not configured yet.
            </span>
            <div className="flex items-center gap-2">
              <label className="font-medium">Preview role:</label>
              <select
                value={user.role}
                onChange={(e) => switchSandboxRole(e.target.value as AppRole)}
                className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-semibold text-amber-900"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <Link to="/erp/settings" className="font-semibold underline hover:text-amber-700">
                Setup Checklist
              </Link>
            </div>
          </div>
        )}

        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-slate-500">
                {user.department_name || 'Yeshwantrao Chavan College of Engineering'}
              </p>
              <p className="text-sm font-bold text-ycce-navy">CampusFlow Smart ERP</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/" className="btn-secondary hidden py-1.5 text-xs sm:inline-flex">
              Public Site <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-ycce-navy">Notifications ({unreadCount} unread)</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-ycce-royal hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          if (n.link_path) navigate(n.link_path);
                        }}
                        className={cn(
                          'block w-full rounded-xl p-2.5 text-left transition hover:bg-slate-50',
                          !n.is_read ? 'bg-blue-50/70 border border-blue-100' : 'border border-transparent'
                        )}
                      >
                        <p className="text-xs font-semibold text-ycce-navy">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Live Toast */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-emerald-200 bg-ycce-navy px-4 py-3 text-xs font-medium text-white shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
