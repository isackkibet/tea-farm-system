import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../../components/StatCard';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { transportService } from '../../../services/tealink';
import type { TransportStats, TransportPickup } from '../../../types';
import { useRealtime } from '../../../hooks/useRealtime';

const STATUS_BADGE: Record<string, { label: string; variant: 'green' | 'blue' | 'amber' | 'red' | 'gray' | 'purple' }> = {
  ASSIGNED: { label: 'Assigned', variant: 'blue' },
  ACCEPTED: { label: 'Accepted', variant: 'blue' },
  ON_THE_WAY: { label: 'On the way', variant: 'amber' },
  ARRIVED: { label: 'Arrived', variant: 'purple' },
  LOADING: { label: 'Loading', variant: 'amber' },
  LOADED: { label: 'Loaded', variant: 'green' },
  IN_TRANSIT: { label: 'In transit', variant: 'amber' },
  DELIVERED: { label: 'Delivered', variant: 'green' },
  CANCELLED: { label: 'Cancelled', variant: 'red' },
};

function PickupCard({ pickup }: { pickup: TransportPickup }) {
  const badge = STATUS_BADGE[pickup.status] ?? STATUS_BADGE.ASSIGNED;
  return (
    <Link
      to={`/buyer/transport/tracking/${pickup.id}`}
      className="block rounded-lg bg-white p-4 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {pickup.vehicle && (
              <span className="text-sm font-bold text-gray-800">{pickup.vehicle.registration}</span>
            )}
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            {pickup.driver ? `Driver: ${pickup.driver.name}` : 'No driver assigned'}
          </p>
          <p className="text-xs text-gray-400">
            {pickup.farm?.name}  {pickup.destination}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold">{Number(pickup.expectedKg).toLocaleString()} KG</p>
          <p className="text-xs text-gray-400">
            {new Date(pickup.pickupDate).toLocaleDateString()}
          </p>
        </div>
      </div>
    </Link>
  );
}

export function TransportDashboard() {
  const [stats, setStats] = useState<TransportStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = () => {
    transportService.stats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadStats(); }, []);

  useRealtime((payload) => {
    if (payload?.type === 'transport:status' || payload?.type === 'transport:location') {
      loadStats();
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transport</h1>
          <p className="text-sm text-gray-500">Manage vehicles, drivers, and tea pickups</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/buyer/transport/routes">
            <Button variant="outline">Routes</Button>
          </Link>
          <Link to="/buyer/transport/pickups">
            <Button>+ New Pickup</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Vehicles" value={stats?.totalVehicles?.toString() ?? '-'} icon="" accent="blue" />
        <StatCard label="Drivers" value={stats?.totalDrivers?.toString() ?? '-'} icon="" accent="green" />
        <StatCard label="Active Pickups" value={stats?.activePickups?.toString() ?? '-'} icon="" accent="amber" />
        <StatCard label="Completed Today" value={stats?.completedToday?.toString() ?? '-'} icon="" accent="green" />
      </div>

      <Card>
        <CardHeader
          title="Active Pickups"
          action={
            <Link to="/buyer/transport/tracking" className="text-sm font-medium text-tea-600 hover:text-tea-700">
              Live Map
            </Link>
          }
        />
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : stats && stats.activePickupList.length > 0 ? (
          <div className="space-y-3 p-4">
            {stats.activePickupList.map((pickup) => (
              <PickupCard key={pickup.id} pickup={pickup} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon=""
            title="No active pickups"
            description="Create a pickup to start tracking tea transport"
            action={
              <Link to="/buyer/transport/pickups">
                <Button>Create Pickup</Button>
              </Link>
            }
          />
        )}
      </Card>
    </div>
  );
}
