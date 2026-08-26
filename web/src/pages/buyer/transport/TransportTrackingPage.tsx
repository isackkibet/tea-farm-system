import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { pickupService, trackingService, loadingService } from '../../../services/tealink';
import { LiveTrackingMap } from '../../../components/LiveTrackingMap';
import { useRealtime } from '../../../hooks/useRealtime';
import type { TransportPickup, TransportLocation, TransportLoadingRecord } from '../../../types';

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

const STATUS_FLOW = ['ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'LOADING', 'LOADED', 'IN_TRANSIT', 'DELIVERED'];

const NEXT_STATUS: Record<string, string> = {
  ASSIGNED: 'ACCEPTED',
  ACCEPTED: 'ON_THE_WAY',
  ON_THE_WAY: 'ARRIVED',
  ARRIVED: 'LOADING',
  LOADING: 'LOADED',
  LOADED: 'IN_TRANSIT',
  IN_TRANSIT: 'DELIVERED',
};

const STATUS_LABEL: Record<string, string> = {
  ASSIGNED: 'Accept',
  ACCEPTED: 'Start Trip',
  ON_THE_WAY: 'Arrived',
  ARRIVED: 'Start Loading',
  LOADING: 'Mark Loaded',
  LOADED: 'Start Transit',
  IN_TRANSIT: 'Mark Delivered',
};

export function TransportTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const [pickup, setPickup] = useState<TransportPickup | null>(null);
  const [locations, setLocations] = useState<TransportLocation[]>([]);
  const [loadingRecord, setLoadingRecord] = useState<TransportLoadingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadPickup = () => {
    if (!id) return;
    pickupService.get(id)
      .then((r) => setPickup(r.pickup))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadLocations = () => {
    if (!id) return;
    trackingService.getHistory(id)
      .then((r) => setLocations(r.locations))
      .catch(() => {});
  };

  const loadLoadingRecord = () => {
    if (!id) return;
    loadingService.get(id)
      .then((r) => setLoadingRecord(r.record))
      .catch(() => {});
  };

  useEffect(() => {
    loadPickup();
    loadLocations();
    loadLoadingRecord();
  }, [id]);

  useRealtime((payload) => {
    if (payload?.pickupId === id) {
      loadPickup();
      loadLocations();
      loadLoadingRecord();
    }
  });

  const advanceStatus = async () => {
    if (!pickup || !NEXT_STATUS[pickup.status]) return;
    setUpdating(true);
    try {
      await pickupService.updateStatus(pickup.id, NEXT_STATUS[pickup.status]);
      loadPickup();
      loadLoadingRecord();
    } catch { /* silent */ } finally {
      setUpdating(false);
    }
  };

  const cancelPickup = async () => {
    if (!pickup) return;
    if (!confirm('Cancel this pickup?')) return;
    setUpdating(true);
    try {
      await pickupService.updateStatus(pickup.id, 'CANCELLED');
      loadPickup();
    } catch { /* silent */ } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-gray-400">Loading pickup...</div>;
  }

  if (!pickup) {
    return <div className="p-8 text-center text-sm text-gray-500">Pickup not found</div>;
  }

  const badge = STATUS_BADGE[pickup.status] ?? STATUS_BADGE.ASSIGNED;
  const currentIdx = STATUS_FLOW.indexOf(pickup.status);
  const latestLocation = locations.length > 0 ? locations[locations.length - 1] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/buyer/transport" className="text-sm text-tea-600 hover:underline">&larr; Back to Transport</Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            {pickup.vehicle?.registration ?? 'Pickup'} — {Number(pickup.expectedKg).toLocaleString()} KG
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={badge.variant}>{badge.label}</Badge>
            <span className="text-sm text-gray-500">
              {pickup.farm?.name} → {pickup.destination}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {NEXT_STATUS[pickup.status] && (
            <Button onClick={advanceStatus} disabled={updating}>
              {STATUS_LABEL[pickup.status] ?? 'Advance'}
            </Button>
          )}
          {!['DELIVERED', 'CANCELLED'].includes(pickup.status) && (
            <Button variant="danger" onClick={cancelPickup} disabled={updating}>Cancel</Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Map + Status Timeline */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader title="Live Tracking" />
            <div className="h-80">
              <LiveTrackingMap
                pickup={pickup}
                locations={locations}
                latestLocation={latestLocation}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Status Timeline" />
            <div className="p-4">
              <div className="flex items-center gap-1 overflow-x-auto pb-2">
                {STATUS_FLOW.map((s, i) => {
                  const isComplete = i <= currentIdx;
                  const isCurrent = s === pickup.status;
                  return (
                    <div key={s} className="flex items-center">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                        isCurrent ? 'bg-tea-600 text-white ring-2 ring-tea-200'
                        : isComplete ? 'bg-tea-500 text-white'
                        : 'bg-gray-200 text-gray-500'
                      }`}>
                        {i + 1}
                      </div>
                      {i < STATUS_FLOW.length - 1 && (
                        <div className={`h-0.5 w-6 ${i < currentIdx ? 'bg-tea-500' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-1 mt-2 overflow-x-auto">
                {STATUS_FLOW.map((s) => (
                  <span key={s} className={`text-[10px] min-w-[60px] text-center ${
                    s === pickup.status ? 'font-bold text-tea-700' : 'text-gray-400'
                  }`}>
                    {STATUS_LABEL[s] ?? s.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Details */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="Pickup Details" />
            <div className="p-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Driver</span>
                <span className="font-medium">{pickup.driver?.name ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Phone</span>
                <span className="font-medium">{pickup.driver?.phone ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Vehicle</span>
                <span className="font-medium">{pickup.vehicle?.registration ?? '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Capacity</span>
                <span className="font-medium">
                  {pickup.vehicle ? `${Number(pickup.vehicle.capacityKg).toLocaleString()} KG` : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Expected KG</span>
                <span className="font-bold">{Number(pickup.expectedKg).toLocaleString()} KG</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Pickup Date</span>
                <span className="font-medium">{new Date(pickup.pickupDate).toLocaleString()}</span>
              </div>
              {latestLocation && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Last seen</span>
                  <span className="font-medium">{new Date(latestLocation.recordedAt).toLocaleTimeString()}</span>
                </div>
              )}
              {pickup.notes && (
                <div className="pt-2 border-t">
                  <p className="text-gray-500 text-xs">Notes</p>
                  <p className="mt-1">{pickup.notes}</p>
                </div>
              )}
            </div>
          </Card>

          {loadingRecord && (
            <Card>
              <CardHeader title="Loading Record" />
              <div className="p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Expected</span>
                  <span>{Number(loadingRecord.expectedKg).toLocaleString()} KG</span>
                </div>
                {loadingRecord.actualKg && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Actual</span>
                    <span className="font-bold">{Number(loadingRecord.actualKg).toLocaleString()} KG</span>
                  </div>
                )}
                {loadingRecord.actualKg && loadingRecord.expectedKg && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Variance</span>
                    <span className={Number(loadingRecord.actualKg) < Number(loadingRecord.expectedKg) ? 'text-red-600' : 'text-green-600'}>
                      {(Number(loadingRecord.actualKg) - Number(loadingRecord.expectedKg)).toLocaleString()} KG
                    </span>
                  </div>
                )}
                {loadingRecord.arrivalTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Arrival</span>
                    <span>{new Date(loadingRecord.arrivalTime).toLocaleTimeString()}</span>
                  </div>
                )}
                {loadingRecord.loadingStartedAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Loading started</span>
                    <span>{new Date(loadingRecord.loadingStartedAt).toLocaleTimeString()}</span>
                  </div>
                )}
                {loadingRecord.loadingFinishedAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Loading finished</span>
                    <span>{new Date(loadingRecord.loadingFinishedAt).toLocaleTimeString()}</span>
                  </div>
                )}
                {loadingRecord.departureTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Departure</span>
                    <span>{new Date(loadingRecord.departureTime).toLocaleTimeString()}</span>
                  </div>
                )}
                {loadingRecord.deliveredAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Delivered</span>
                    <span>{new Date(loadingRecord.deliveredAt).toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Status Log" />
            <div className="p-4 space-y-2 max-h-60 overflow-y-auto">
              {pickup.statusLogs && pickup.statusLogs.length > 0 ? (
                pickup.statusLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2 text-xs">
                    <span className="text-gray-400 shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    <span className="font-medium">{STATUS_BADGE[log.status]?.label ?? log.status}</span>
                    {log.note && <span className="text-gray-500">— {log.note}</span>}
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400">No status updates yet</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
