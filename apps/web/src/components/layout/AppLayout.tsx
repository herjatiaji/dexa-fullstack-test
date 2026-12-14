import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardCheck,
  Clock,
  History,
  LayoutDashboard,
  LogOut,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../ui';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isHrd = user?.role === 'HR_ADMIN';

  const navItems: NavItem[] = isHrd
    ? [
        {
          to: '/hrd/dashboard',
          label: 'Dashboard',
          shortLabel: 'Beranda',
          icon: <LayoutDashboard className="h-5 w-5" />,
        },
        {
          to: '/hrd/monitoring',
          label: 'Monitoring Absensi',
          shortLabel: 'Absensi',
          icon: <ClipboardCheck className="h-5 w-5" />,
        },
        {
          to: '/hrd/employees',
          label: 'Data Karyawan',
          shortLabel: 'Karyawan',
          icon: <Users className="h-5 w-5" />,
        },
        {
          to: '/profile',
          label: 'Profil Saya',
          shortLabel: 'Profil',
          icon: <User className="h-5 w-5" />,
        },
      ]
    : [
        {
          to: '/attendance',
          label: 'Absensi WFH',
          shortLabel: 'Absensi',
          icon: <Clock className="h-5 w-5" />,
        },
        {
          to: '/attendance/history',
          label: 'Riwayat Absensi',
          shortLabel: 'Riwayat',
          icon: <History className="h-5 w-5" />,
        },
        {
          to: '/profile',
          label: 'Profil Saya',
          shortLabel: 'Profil',
          icon: <User className="h-5 w-5" />,
        },
      ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayName = user?.employee?.fullName || user?.email || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const homePath = isHrd ? '/hrd/dashboard' : '/attendance';

  return (
    <div className="min-h-[100dvh] bg-slate-50 md:flex phone-land:flex">
      {/* Compact Left Navigation Rail: Tablet (md..lg) & Mobile Landscape (phone-land) */}
      <aside className="sticky top-0 z-30 hidden h-[100dvh] w-[76px] shrink-0 flex-col items-center border-r border-slate-200 bg-white py-3 md:flex lg:hidden phone-land:flex">
        <Link
          to={homePath}
          title="Dexa WFH"
          className="mb-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm"
        >
          <Building2 className="h-5 w-5" />
        </Link>

        <nav className="flex flex-1 flex-col items-center gap-1.5 overflow-y-auto px-1.5 py-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/attendance'}
              title={item.label}
              className={({ isActive }) =>
                `flex w-16 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.icon}
              <span className="truncate">{item.shortLabel}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          title="Keluar"
          className="mt-2 flex w-14 flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[10px] font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </aside>

      {/* Full Sidebar: Desktop & High-Res / Tall Monitors (lg+) */}
      <aside className="sticky top-0 z-30 hidden h-[100dvh] w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <Link to={homePath} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">Dexa WFH</p>
              <p className="text-[11px] text-slate-500">
                {isHrd ? 'Portal Admin HRD' : 'Portal Karyawan'}
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/attendance'}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <span className="[&>svg]:h-4 [&>svg]:w-4">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 rounded-lg bg-slate-50 p-3">
            <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
            <div className="mt-2">
              <StatusBadge status={user?.role || 'EMPLOYEE'} />
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        {/* Top App Bar (HR+ compact style on mobile, slim in phone-landscape, full on desktop) */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:h-16 lg:px-8 2xl:px-10 phone-land:h-12">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to={homePath}
              className="flex items-center gap-2 md:hidden phone-land:hidden"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-none text-slate-900">Dexa WFH</p>
                <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                  {isHrd ? 'HRD Admin' : 'Employee App'}
                </p>
              </div>
            </Link>

            <div className="hidden truncate text-sm text-slate-500 md:block phone-land:block phone-land:text-xs">
              {user?.employee?.department?.name
                ? `${user.employee.department.name} · ${user.employee.position}`
                : 'Sistem Absensi WFH & Monitoring Karyawan'}
            </div>
          </div>

          <div className="flex min-w-0 shrink-0 items-center gap-2.5">
            <div className="min-w-0 text-right">
              <p className="max-w-[140px] truncate text-xs font-semibold text-slate-900 sm:max-w-[220px] sm:text-sm">
                {displayName}
              </p>
              <p className="text-[11px] text-slate-500">
                {user?.employee?.employeeCode || user?.role}
              </p>
            </div>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800 sm:h-9 sm:w-9">
              {initials || 'DX'}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 md:hidden phone-land:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Workspace Content (extra bottom padding on mobile portrait for fixed Bottom Tab Bar) */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 pb-24 pt-4 sm:px-6 sm:py-6 md:pb-8 lg:px-8 lg:py-8 2xl:max-w-[1640px] 2xl:px-10 phone-land:px-4 phone-land:py-3 phone-land:pb-5">
          <Outlet />
        </main>
      </div>

      {/* HR+ Native-Style Bottom Navigation Bar: Mobile Portrait ONLY */}
      <nav
        aria-label="Navigasi utama"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pt-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur md:hidden phone-land:hidden"
      >
        <div
          className="mx-auto grid max-w-md gap-1"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/attendance'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-500 active:bg-slate-100'
                }`
              }
            >
              <span className="[&>svg]:h-5 [&>svg]:w-5">{item.icon}</span>
              <span className="truncate">{item.shortLabel}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
