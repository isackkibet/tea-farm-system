import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../context/auth-context';
import { Avatar } from '../components/ui/Avatar';
import { NotificationBell } from '../components/NotificationBell';
import type { Role } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: string;
}

const NAV: Record<Role, NavItem[]> = {
  FARMER: [
    { to: '/farmer', label: 'Overview', icon: '🏡' },
    { to: '/farmer/operations', label: 'Farm Operations', icon: '🌾' },
    { to: '/farmer/workers', label: 'Workers', icon: '👷' },
    { to: '/farmer/attendance', label: 'Attendance', icon: '📋' },
    { to: '/farmer/production', label: 'Production', icon: '📊' },
    { to: '/farmer/factories', label: 'Factory Prices', icon: '🏭' },
    { to: '/farmer/worker-payments', label: 'Worker Payments', icon: '💰' },
    { to: '/farmer/fields', label: 'Farm Fields', icon: '🗺️' },
    { to: '/farmer/activities', label: 'Activities', icon: '🧪' },
    { to: '/farmer/analytics', label: 'Analytics', icon: '📈' },
    { to: '/farmer/profile', label: 'My Profile', icon: '👤' },
    { to: '/farmer/farms', label: 'My Farms', icon: '🌿' },
    { to: '/farmer/managers', label: 'Managers', icon: '🔑' },
    { to: '/farmer/availability', label: 'Tea Availability', icon: '🍃' },
    { to: '/farmer/requests', label: 'Requests', icon: '📥' },
    { to: '/farmer/collections', label: 'Collections', icon: '📦' },
    { to: '/farmer/payments', label: 'Payments', icon: '💰' },
    { to: '/farmer/jobs', label: 'Plucking Jobs', icon: '🔧' },
    { to: '/farmer/pluckers', label: 'Find Pluckers', icon: '🔍' },
    { to: '/farmer/notifications', label: 'Notifications', icon: '🔔' },
  ],
  MANAGER: [
    { to: '/manager', label: 'Overview', icon: '🏡' },
    { to: '/manager/farms', label: 'My Farms', icon: '🌿' },
    { to: '/manager/workers', label: 'Workers', icon: '👷' },
    { to: '/manager/attendance', label: 'Attendance', icon: '📋' },
    { to: '/manager/production', label: 'Production', icon: '📊' },
    { to: '/manager/factories', label: 'Factory Prices', icon: '🏭' },
    { to: '/manager/worker-payments', label: 'Worker Payments', icon: '💰' },
    { to: '/manager/analytics', label: 'Analytics', icon: '📈' },
    { to: '/manager/invitations', label: 'Invitations', icon: '✉️' },
    { to: '/manager/notifications', label: 'Notifications', icon: '🔔' },
  ],
  BUYER: [
    { to: '/buyer', label: 'Overview', icon: '🏡' },
    { to: '/buyer/transport', label: 'Transport', icon: '🚛' },
    { to: '/buyer/nearby-map', label: 'Nearby Map', icon: '🗺️' },
    { to: '/buyer/find-tea', label: 'Find Tea', icon: '🌱' },
    { to: '/buyer/farmers', label: 'Farmers', icon: '👨‍🌾' },
    { to: '/buyer/requests', label: 'Requests', icon: '📥' },
    { to: '/buyer/collections', label: 'Collections', icon: '📦' },
    { to: '/buyer/stk', label: 'STK Push', icon: '📲' },
    { to: '/buyer/payments', label: 'Payments', icon: '💰' },
    { to: '/buyer/reports', label: 'Reports', icon: '📊' },
    { to: '/buyer/expenses', label: 'Expenses', icon: '🧾' },
    { to: '/buyer/notifications', label: 'Notifications', icon: '🔔' },
  ],
  PLUCKER: [
    { to: '/plucker', label: 'Overview', icon: '🏡' },
    { to: '/plucker/find-jobs', label: 'Find Jobs', icon: '🔍' },
    { to: '/plucker/applications', label: 'Applications', icon: '📝' },
    { to: '/plucker/profile', label: 'Profile', icon: '👤' },
    { to: '/plucker/schedule', label: 'Schedule', icon: '📅' },
    { to: '/plucker/earnings', label: 'Earnings', icon: '💰' },
    { to: '/plucker/notifications', label: 'Notifications', icon: '🔔' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', icon: '🏡' },
    { to: '/admin/users', label: 'Users', icon: '👥' },
    { to: '/admin/verifications', label: 'Verifications', icon: '✅' },
    { to: '/admin/payments', label: 'Payments', icon: '💰' },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: '📋' },
    { to: '/admin/notifications', label: 'Notifications', icon: '🔔' },
  ],
};

/** Bottom nav shows the first 5 items for mobile */
const BOTTOM_NAV_COUNT = 5;

const ROLE_LABEL: Record<Role, string> = {
  FARMER: 'Farmer',
  BUYER: 'Tea Buyer',
  PLUCKER: 'Tea Plucker',
  ADMIN: 'Administrator',
  MANAGER: 'Farm Manager',
};

const ROLE_COLOR: Record<Role, string> = {
  FARMER: 'bg-tea-600',
  BUYER: 'bg-blue-600',
  PLUCKER: 'bg-amber-500',
  ADMIN: 'bg-purple-600',
  MANAGER: 'bg-emerald-600',
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  const nav = NAV[user.role];
  const bottomNav = nav.slice(0, BOTTOM_NAV_COUNT);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-tea-50 text-tea-700'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    }`;

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ROLE_COLOR[user.role]} text-sm font-bold text-white`}>
          T
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-tight">TeaLink</p>
          <p className="truncate text-xs text-gray-400">{ROLE_LABEL[user.role]}</p>
        </div>
      </div>

      {/* Nav items */}
      <nav className="mt-1 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.label === 'Overview'}
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <span className="text-base leading-none" aria-hidden="true">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-left text-xs text-gray-500 hover:bg-gray-50 hover:text-gray-700"
        >
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* ── Desktop sidebar ── */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-gray-200 bg-white lg:flex">
        {sidebarContent}
      </aside>

      {/* ── Mobile sidebar overlay ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" aria-modal="true" role="dialog">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          {/* Drawer */}
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-gray-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* ── Main content area ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top header (visible on all sizes) */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
          {/* Mobile menu button */}
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Mobile logo (only on small screens) */}
          <div className="flex items-center gap-2 lg:hidden">
            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${ROLE_COLOR[user.role]} text-xs font-bold text-white`}>
              T
            </span>
            <span className="text-sm font-bold">TeaLink</span>
          </div>

          {/* Desktop: page context placeholder — spacer */}
          <div className="hidden flex-1 lg:block" />

          {/* Right side: notification bell + user avatar */}
          <div className="flex items-center gap-2">
            <NotificationBell />
            <span className="hidden text-sm font-medium text-gray-700 sm:block">{user.name}</span>
            <Avatar name={user.name} size="sm" />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 pb-20 sm:p-6 sm:pb-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* ── Mobile bottom nav ── */}
      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-30 flex border-t border-gray-200 bg-white lg:hidden"
        aria-label="Mobile navigation"
      >
        {bottomNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.label === 'Overview'}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-center transition-colors ${
                isActive ? 'text-tea-700' : 'text-gray-400 hover:text-gray-600'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-colors ${
                    isActive ? 'bg-tea-50' : ''
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="text-[10px] font-medium leading-none">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
