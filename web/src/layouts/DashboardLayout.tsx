import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../context/auth-context';
import { dashboardPathForRole } from '../components/RequireAuth';
import type { Role } from '../types';

interface NavItem {
  to: string;
  label: string;
}

const NAV: Record<Role, NavItem[]> = {
  FARMER: [
    { to: '/farmer', label: 'Overview' },
    { to: '/farmer/farms', label: 'My Farms' },
    { to: '/farmer/availability', label: 'Tea Availability' },
    { to: '/farmer/collections', label: 'Collections' },
    { to: '/farmer/payments', label: 'Payments' },
    { to: '/farmer/jobs', label: 'Plucking Jobs' },
    { to: '/farmer/pluckers', label: 'Find Pluckers' },
  ],
  BUYER: [
    { to: '/buyer', label: 'Overview' },
    { to: '/buyer/find-tea', label: 'Find Tea' },
    { to: '/buyer/farmers', label: 'Farmers' },
    { to: '/buyer/collections', label: 'Collections' },
    { to: '/buyer/payments', label: 'Payments' },
    { to: '/buyer/reports', label: 'Reports' },
    { to: '/buyer/expenses', label: 'Expenses' },
  ],
  PLUCKER: [
    { to: '/plucker', label: 'Overview' },
    { to: '/plucker/find-jobs', label: 'Find Jobs' },
    { to: '/plucker/applications', label: 'My Applications' },
    { to: '/plucker/ratings', label: 'Ratings' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/verifications', label: 'Verifications' },
    { to: '/admin/transactions', label: 'Transactions' },
    { to: '/admin/disputes', label: 'Disputes' },
    { to: '/admin/audit-logs', label: 'Audit Logs' },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  FARMER: 'Farmer',
  BUYER: 'Tea Buyer',
  PLUCKER: 'Tea Plucker',
  ADMIN: 'Administrator',
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  const nav = NAV[user.role];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 flex-col border-r border-gray-200 bg-white">
        <div className="flex items-center gap-2 px-6 py-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-tea-600 text-lg font-bold text-white">
            T
          </span>
          <div>
            <p className="text-base font-bold leading-tight">TeaLink</p>
            <p className="text-xs text-gray-400">{ROLE_LABEL[user.role]}</p>
          </div>
        </div>

        <nav className="mt-2 flex-1 space-y-1 px-3">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.label === 'Overview'}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-tea-50 text-tea-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-gray-200 p-4">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-gray-400">{user.email}</p>
          <button
            onClick={handleLogout}
            className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-gray-50 p-8">
        <Outlet />
      </main>
    </div>
  );
}
