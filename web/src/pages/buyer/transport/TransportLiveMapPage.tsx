import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { transportService } from '../../../services/tealink';
import { LiveTrackingMap } from '../../../components/LiveTrackingMap';
import type { TransportPickup } from '../../../types';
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

export function TransportLiveMapPage() {
  const [pickups, setPickups] = useState<TransportPickup[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPickups = () => {
    transportService.stats()
      .then((r) => setPickups(r.activePickupList))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadPickups(); }, []);

  useRealtime((payload) => {
    if (payload?.type === 'transport:location' || payload?.type === 'transport:status') {
      loadPickups();
    }
  });

  const selectedPickup = pickups.length > 0 ? pickups[0] : null;
  const firstLocation = selectedPickup?.locations?.length ? selectedPickup.locations[selectedPickup.locations.length - 1] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/buyer/transport" className="text-sm text-tea-600 hover:underline">&larr; Transport</Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Live Transport Map</h1>
          <p className="text-sm text-gray-500">Track all active pickups in real time</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <div className="h-[500px]">
              {selectedPickup ? (
                <LiveTrackingMap
                  pickup={selectedPickup}
                  locations={selectedPickup.locations ?? []}
                  latestLocation={firstLocation ?? null}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  {loading ? 'Loading...' : 'No active pickups to track'}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <Card>
            <CardHeader title={`Active Pickups (${pickups.length})`} />
            <div className="divide-y max-h-[460px] overflow-y-auto">
              {pickups.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-400">No active pickups</div>
              ) : (
                pickups.map((p) => {
                  const badge = STATUS_BADGE[p.status] ?? STATUS_BADGE.ASSIGNED;
                  return (
                    <Link
                      key={p.id}
                      to={`/buyer/transport/tracking/${p.id}`}
                      className="block p-3 hover:bg-gray-50 transition"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {p.vehicle && <span className="font-bold text-sm">{p.vehicle.registration}</span>}
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </div>
                        <span className="font-bold text-sm">{Number(p.expectedKg).toLocaleString()} KG</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {p.driver?.name ?? 'No driver'} • {p.farm?.name ?? ''} → {p.destination}
                      </p>
                      {p.locations && p.locations.length > 0 && (
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          Last GPS: {new Date(p.locations[p.locations.length - 1].recordedAt).toLocaleTimeString()}
                        </p>
                      )}
                    </Link>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
