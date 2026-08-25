import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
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

export function ManagerFarmsPage() {
  const [farms, setFarms] = useState<ManagedFarmEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    farmManagerService
      .myManagedFarms()
      .then((res) => setFarms(res.farms))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Managed Farms</h1>
        <p className="mt-1 text-sm text-gray-500">
          Farms you've been assigned to manage.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {farms.map((entry) => (
          <Card key={entry.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">{entry.farm.name}</h3>
                {entry.farm.location && (
                  <p className="mt-1 text-sm text-gray-500">📍 {entry.farm.location}</p>
                )}
              </div>
              <Badge variant="green">Active</Badge>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-gray-50 p-3 text-center">
                <p className="text-2xl font-bold text-emerald-600">{entry.farm._count.workers}</p>
                <p className="text-xs text-gray-500">Workers</p>
              </div>
              {entry.farm.sizeAcres && (
                <div className="rounded-lg bg-gray-50 p-3 text-center">
                  <p className="text-2xl font-bold text-blue-600">{entry.farm.sizeAcres}</p>
                  <p className="text-xs text-gray-500">Acres</p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-1">
              {entry.canManageWorkers && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">Workers</span>}
              {entry.canManageAttendance && <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">Attendance</span>}
              {entry.canManageProduction && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">Production</span>}
              {entry.canViewReports && <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-medium text-purple-700">Reports</span>}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <Link
                to={`/manager/workers?farmId=${entry.farmId}`}
                className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-center text-xs font-medium text-gray-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
              >
                👷 Workers
              </Link>
              <Link
                to={`/manager/attendance?farmId=${entry.farmId}`}
                className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-center text-xs font-medium text-gray-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
              >
                📋 Attendance
              </Link>
              <Link
                to={`/manager/production?farmId=${entry.farmId}`}
                className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-center text-xs font-medium text-gray-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
              >
                📊 Production
              </Link>
            </div>
          </Card>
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
  );
}
