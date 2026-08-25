import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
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

const ROLE_BADGE: Record<string, { label: string; variant: 'green' | 'blue' | 'amber' | 'purple' }> = {
  FARMER: { label: 'Farmer', variant: 'green' },
  BUYER: { label: 'Buyer', variant: 'blue' },
  PLUCKER: { label: 'Plucker', variant: 'amber' },
  ADMIN: { label: 'Admin', variant: 'purple' },
};

export function AdminDashboard() {
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [recentUsers, setRecentUsers] = useState<UsersResponse['users']>([]);
  const [pendingFarmers, setPendingFarmers] = useState<PendingFarmer[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [roleCounts, setRoleCounts] = useState({ FARMER: 0, BUYER: 0, PLUCKER: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      // total users + recent 5
      api<UsersResponse>('/users?page=1&limit=5').then((res) => {
        setTotalUsers(res.pagination.total);
        setRecentUsers(res.users);
      }),
      // pending verifications
      farmerService.listPending().then((res) => setPendingFarmers(res.farmers)).catch(() => {}),
      // audit logs
      api<AuditResponse>('/audit?limit=5').then((res) => setAuditLogs(res.logs)).catch(() => {}),
      // role breakdown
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
      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Overview</h1>
        <p className="mt-1 text-sm text-gray-500">Platform-wide statistics and pending actions.</p>
      </div>

      {/* ── Pending verifications alert ── */}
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
            Review now →
          </Link>
        </div>
      )}

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={totalUsers === null ? '…' : String(totalUsers)}
          sub="Farmers, buyers & pluckers"
          icon={<span>👥</span>}
        />
        <StatCard
          label="Farmers"
          value={String(roleCounts.FARMER)}
          sub="Registered farmers"
          accent="green"
          icon={<span>👨‍🌾</span>}
        />
        <StatCard
          label="Buyers"
          value={String(roleCounts.BUYER)}
          sub="Registered buyers"
          accent="blue"
          icon={<span>🧑‍💼</span>}
        />
        <StatCard
          label="Pending Verifications"
          value={String(pendingFarmers.length)}
          sub="Awaiting admin review"
          accent={pendingFarmers.length > 0 ? 'red' : 'green'}
          icon={<span>✅</span>}
        />
      </div>

      {/* ── Role breakdown ── */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { role: 'FARMER', count: roleCounts.FARMER, icon: '👨‍🌾', color: 'bg-tea-50 text-tea-700 border-tea-100' },
          { role: 'BUYER', count: roleCounts.BUYER, icon: '🧑‍💼', color: 'bg-blue-50 text-blue-700 border-blue-100' },
          { role: 'PLUCKER', count: roleCounts.PLUCKER, icon: '👷', color: 'bg-amber-50 text-amber-700 border-amber-100' },
        ].map((r) => (
          <div key={r.role} className={`flex items-center gap-3 rounded-xl border px-4 py-4 ${r.color}`}>
            <span className="text-2xl" aria-hidden="true">{r.icon}</span>
            <div>
              <p className="text-xl font-bold">{r.count}</p>
              <p className="text-xs font-medium capitalize">{r.role.toLowerCase()}s</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Recent users + Pending verifications ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent sign-ups */}
        <Card>
          <CardHeader
            title="Recent Sign-ups"
            action={
              <Link to="/admin/users" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                View all →
              </Link>
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {recentUsers.map((u) => {
              const b = ROLE_BADGE[u.role] ?? { label: u.role, variant: 'gray' as const };
              return (
                <li key={u.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      Joined {new Date(u.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={b.variant}>{b.label}</Badge>
                    {u.status !== 'ACTIVE' && (
                      <Badge variant="red">{u.status}</Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {recentUsers.length === 0 && !loading && (
            <EmptyState icon="👥" title="No users yet" />
          )}
        </Card>

        {/* Pending verifications */}
        <Card>
          <CardHeader
            title="Pending Verifications"
            action={
              pendingFarmers.length > 0 ? (
                <Badge variant="amber">{pendingFarmers.length}</Badge>
              ) : undefined
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {pendingFarmers.slice(0, 4).map((f) => (
              <li key={f.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{f.name}</p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {f.phone}{f.farmName ? ` · ${f.farmName}` : ''}{f.location ? ` · ${f.location}` : ''}
                  </p>
                </div>
                <Badge variant="amber">Pending</Badge>
              </li>
            ))}
          </ul>
          {pendingFarmers.length === 0 && !loading && (
            <EmptyState icon="✅" title="All caught up" description="No farmers waiting for verification." />
          )}
          {pendingFarmers.length > 0 && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <Link to="/admin/verifications" className="text-sm font-medium text-tea-600 hover:text-tea-700">
                Review verifications →
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* ── Recent audit logs ── */}
      <Card>
        <CardHeader
          title="Recent Activity"
          action={
            <Link to="/admin/audit-logs" className="text-xs font-medium text-tea-600 hover:text-tea-700">
              View full log →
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
          <EmptyState icon="📋" title="No activity yet" />
        )}
      </Card>

      {/* ── Quick actions ── */}
      <Card>
        <CardHeader title="Quick Actions" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { to: '/admin/users', icon: '👥', label: 'Manage Users' },
            { to: '/admin/verifications', icon: '✅', label: 'Verifications' },
            { to: '/admin/payments', icon: '💰', label: 'Payments' },
            { to: '/admin/audit-logs', icon: '📋', label: 'Audit Logs' },
          ].map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-gray-50 px-3 py-4 text-center text-xs font-medium text-gray-700 transition-colors hover:border-tea-200 hover:bg-tea-50 hover:text-tea-700"
            >
              <span className="text-xl">{a.icon}</span>
              {a.label}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
