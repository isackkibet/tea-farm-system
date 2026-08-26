import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { api } from '../../api/client';
import { farmerService } from '../../services/tealink';
import type { FarmerProfile } from '../../types';

interface UsersResponse {
  users: { id: string; name: string; role: string; status: string; createdAt: string }[];
  pagination: { total: number };
}

interface AuditEntry {
  id: string;
  action: string;
  userId: string | null;
  userName?: string | null;
  createdAt: string;
}

interface AuditResponse {
  logs: AuditEntry[];
}

type PendingFarmer = FarmerProfile & { id: string; name: string; phone: string };

export function AdminDashboard() {
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [recentUsers, setRecentUsers] = useState<UsersResponse['users']>([]);
  const [pendingFarmers, setPendingFarmers] = useState<PendingFarmer[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [roleCounts, setRoleCounts] = useState({ FARMER: 0, BUYER: 0, PLUCKER: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api<UsersResponse>('/users?page=1&limit=5').then((res) => {
        setTotalUsers(res.pagination.total);
        setRecentUsers(res.users);
      }),
      farmerService.listPending().then((res) => setPendingFarmers(res.farmers)).catch(() => {}),
      api<AuditResponse>('/audit?limit=5').then((res) => setAuditLogs(res.logs)).catch(() => {}),
      Promise.all([
        api<UsersResponse>('/users?role=FARMER&limit=1').then((r) => r.pagination.total),
        api<UsersResponse>('/users?role=BUYER&limit=1').then((r) => r.pagination.total),
        api<UsersResponse>('/users?role=PLUCKER&limit=1').then((r) => r.pagination.total),
      ]).then(([farmers, buyers, pluckers]) =>
        setRoleCounts({ FARMER: farmers, BUYER: buyers, PLUCKER: pluckers }),
      ).catch(() => {}),
    ])
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Overview</h1>
        <p className="mt-1 text-sm text-gray-500">Platform-wide stats and pending actions.</p>
      </div>

      {!loading && pendingFarmers.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-800">
              {pendingFarmers.length} farmer{pendingFarmers.length > 1 ? 's' : ''} waiting for verification
            </p>
            <p className="mt-0.5 text-xs text-amber-700">
              Review their profiles and approve or reject their accounts.
            </p>
          </div>
          <Link
            to="/admin/verifications"
            className="shrink-0 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
          >
            Review now
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={totalUsers === null ? '...' : String(totalUsers)}
          sub="Farmers, buyers and pluckers"
        />
        <StatCard
          label="Farmers"
          value={String(roleCounts.FARMER)}
          sub="Registered"
          accent="green"
        />
        <StatCard
          label="Buyers"
          value={String(roleCounts.BUYER)}
          sub="Registered"
          accent="blue"
        />
        <StatCard
          label="Pending Verifications"
          value={String(pendingFarmers.length)}
          sub="Awaiting review"
          accent={pendingFarmers.length > 0 ? 'red' : 'green'}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { role: 'Farmers', count: roleCounts.FARMER, color: 'bg-tea-50 text-tea-700' },
          { role: 'Buyers', count: roleCounts.BUYER, color: 'bg-blue-50 text-blue-700' },
          { role: 'Pluckers', count: roleCounts.PLUCKER, color: 'bg-amber-50 text-amber-700' },
        ].map((r) => (
          <div key={r.role} className={`flex items-center gap-3 rounded-xl px-4 py-4 ${r.color}`}>
            <div>
              <p className="text-xl font-bold">{r.count}</p>
              <p className="text-xs font-medium">{r.role}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent Sign-ups"
            action={
              <Link to="/admin/users" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                View all
              </Link>
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {recentUsers.map((u) => {
              const roleColors: Record<string, string> = {
                FARMER: 'text-green-600',
                BUYER: 'text-blue-600',
                PLUCKER: 'text-amber-600',
                ADMIN: 'text-purple-600',
              };
              return (
                <li key={u.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      Joined {new Date(u.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${roleColors[u.role] ?? 'text-gray-500'}`}>{u.role}</span>
                    {u.status !== 'ACTIVE' && (
                      <span className="text-xs font-medium text-red-600">{u.status}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {recentUsers.length === 0 && !loading && (
            <EmptyState icon="" title="No users yet" />
          )}
        </Card>

        <Card>
          <CardHeader
            title="Pending Verifications"
            action={
              pendingFarmers.length > 0 ? (
                <span className="text-xs font-medium text-amber-600">{pendingFarmers.length} waiting</span>
              ) : undefined
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {pendingFarmers.slice(0, 4).map((f) => (
              <li key={f.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{f.name}</p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {f.phone}{f.farmName ? ` -- ${f.farmName}` : ''}{f.location ? ` -- ${f.location}` : ''}
                  </p>
                </div>
                <span className="text-xs font-medium text-amber-600">Pending</span>
              </li>
            ))}
          </ul>
          {pendingFarmers.length === 0 && !loading && (
            <EmptyState icon="" title="All caught up" description="No farmers waiting for verification." />
          )}
          {pendingFarmers.length > 0 && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <Link to="/admin/verifications" className="text-sm font-medium text-tea-600 hover:text-tea-700">
                Review verifications
              </Link>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent Activity"
          action={
            <Link to="/admin/audit-logs" className="text-xs font-medium text-tea-600 hover:text-tea-700">
              View full log
            </Link>
          }
        />
        <ul className="mt-4 divide-y divide-gray-100">
          {auditLogs.map((log) => (
            <li key={log.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{log.action.replace(/_/g, ' ')}</p>
                {log.userName && (
                  <p className="mt-0.5 text-xs text-gray-400">by {log.userName}</p>
                )}
              </div>
              <span className="shrink-0 text-xs text-gray-400">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
        {auditLogs.length === 0 && !loading && (
          <EmptyState icon="" title="No activity yet" />
        )}
      </Card>

      <Card>
        <CardHeader title="Quick Actions" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { to: '/admin/users', label: 'Manage Users' },
            { to: '/admin/verifications', label: 'Verifications' },
            { to: '/admin/payments', label: 'Payments' },
            { to: '/admin/audit-logs', label: 'Audit Logs' },
          ].map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-gray-50 px-3 py-4 text-center text-xs font-medium text-gray-700 transition-colors hover:bg-tea-50 hover:text-tea-700"
            >
              {a.label}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
