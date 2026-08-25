import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../context/auth-context';
import { farmManagerService } from '../../services/tealink';
import type { Farm } from '../../types';

interface ManagedFarm extends Farm {
  _count: { workers: number };
}

interface ManagedFarmEntry {
  id: string;
  farmId: string;
  userId: string;
  canManageWorkers: boolean;
  canManageAttendance: boolean;
  canManageProduction: boolean;
  canViewReports: boolean;
  farm: ManagedFarm;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function ManagerDashboard() {
  const { user } = useAuth();
  const [farms, setFarms] = useState<ManagedFarmEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    farmManagerService
      .myManagedFarms()
      .then((res) => setFarms(res.farms))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {greeting()}, {firstName} 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          You're managing {farms.length} farm(s). Here's the overview.
        </p>
      </div>

      {/* Role info banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl">🔑</span>
          <div>
            <p className="text-sm font-semibold text-emerald-800">Farm Manager</p>
            <p className="mt-0.5 text-xs text-emerald-700">
              You can manage workers, attendance, and production. Financial settings are managed by the farm owner.
            </p>
          </div>
        </div>
      </div>

      {/* Managed farms */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
          My Managed Farms
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {farms.map((entry) => (
            <Link
              key={entry.id}
              to={`/manager/workers?farmId=${entry.farmId}`}
              className="flex flex-col rounded-xl border border-gray-100 bg-gray-50 p-4 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-800">{entry.farm.name}</h3>
                <Badge variant="green">Active</Badge>
              </div>
              {entry.farm.location && (
                <p className="mt-1 text-xs text-gray-400">📍 {entry.farm.location}</p>
              )}
              <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                <span>👷 {entry.farm._count.workers} workers</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {entry.canManageWorkers && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">Workers</span>}
                {entry.canManageAttendance && <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">Attendance</span>}
                {entry.canManageProduction && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">Production</span>}
                {entry.canViewReports && <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">Reports</span>}
              </div>
            </Link>
          ))}
        </div>
        {farms.length === 0 && !loading && (
          <EmptyState
            icon="🔑"
            title="No farms assigned"
            description="Ask a farm owner to invite you as a manager."
          />
        )}
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader title="Quick Actions" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { to: '/manager/workers', icon: '👷', label: 'Workers' },
            { to: '/manager/attendance', icon: '📋', label: 'Attendance' },
            { to: '/manager/production', icon: '📊', label: 'Production' },
            { to: '/manager/invitations', icon: '✉️', label: 'Invitations' },
          ].map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-gray-50 px-3 py-4 text-center text-xs font-medium text-gray-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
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
