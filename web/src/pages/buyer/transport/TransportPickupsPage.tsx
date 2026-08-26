import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { pickupService, farmService, driverService, vehicleService } from '../../../services/tealink';
import type { TransportPickup, Farm, TransportDriver, TransportVehicle } from '../../../types';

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

export function TransportPickupsPage() {
  const [pickups, setPickups] = useState<TransportPickup[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [drivers, setDrivers] = useState<TransportDriver[]>([]);
  const [vehicles, setVehicles] = useState<TransportVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [form, setForm] = useState({
    farmId: '', driverId: '', vehicleId: '', destination: '',
    expectedKg: '', pickupDate: '', notes: '',
  });

  useEffect(() => {
    Promise.all([
      pickupService.list().then((r) => setPickups(r.pickups)),
      farmService.list().then((r) => setFarms(r.farms)),
      driverService.list().then((r) => setDrivers(r.drivers)),
      vehicleService.list().then((r) => setVehicles(r.vehicles)),
    ]).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filteredPickups = statusFilter
    ? pickups.filter((p) => p.status === statusFilter)
    : pickups;

  const handleCreate = async () => {
    if (!form.farmId || !form.destination || !form.expectedKg || !form.pickupDate) return;
    setSaving(true);
    try {
      const res = await pickupService.create({
        farmId: form.farmId,
        driverId: form.driverId || undefined,
        vehicleId: form.vehicleId || undefined,
        destination: form.destination,
        expectedKg: Number(form.expectedKg),
        pickupDate: form.pickupDate,
        notes: form.notes || undefined,
      });
      setPickups((prev) => [res.pickup, ...prev]);
      setForm({ farmId: '', driverId: '', vehicleId: '', destination: '', expectedKg: '', pickupDate: '', notes: '' });
      setShowForm(false);
    } catch { /* silent */ } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pickups</h1>
          <p className="text-sm text-gray-500">Create and manage transport pickups</p>
        </div>
        <Button onClick={() => setShowForm(true)}>+ New Pickup</Button>
      </div>

      {showForm && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Create Pickup</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <select className="rounded-lg border px-3 py-2 text-sm" value={form.farmId} onChange={(e) => setForm({ ...form, farmId: e.target.value })}>
                <option value="">Select farm</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Destination (e.g. Kapkatet Factory)" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Expected KG" type="number" value={form.expectedKg} onChange={(e) => setForm({ ...form, expectedKg: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" type="datetime-local" value={form.pickupDate} onChange={(e) => setForm({ ...form, pickupDate: e.target.value })} />
              <select className="rounded-lg border px-3 py-2 text-sm" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
                <option value="">Select driver (optional)</option>
                {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>)}
              </select>
              <select className="rounded-lg border px-3 py-2 text-sm" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
                <option value="">Select vehicle (optional)</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.registration} ({Number(v.capacityKg).toLocaleString()} KG)</option>)}
              </select>
              <input className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Pickup'}</Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="flex gap-2 flex-wrap">
        {['', 'ASSIGNED', 'ON_THE_WAY', 'ARRIVED', 'LOADING', 'IN_TRANSIT', 'DELIVERED'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              statusFilter === s ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader title="Pickup List" />
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : filteredPickups.length === 0 ? (
          <EmptyState icon="📦" title="No pickups" description="Create your first transport pickup" action={<Button onClick={() => setShowForm(true)}>New Pickup</Button>} />
        ) : (
          <div className="divide-y">
            {filteredPickups.map((p) => {
              const badge = STATUS_BADGE[p.status] ?? STATUS_BADGE.ASSIGNED;
              return (
                <Link key={p.id} to={`/buyer/transport/tracking/${p.id}`} className="flex items-center justify-between p-4 hover:bg-gray-50 transition">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {p.vehicle && <span className="font-bold text-sm">{p.vehicle.registration}</span>}
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {p.farm?.name} → {p.destination}
                      {p.driver ? ` • Driver: ${p.driver.name}` : ''}
                    </p>
                  </div>
                  <div className="text-right ml-4">
                    <p className="font-bold">{Number(p.expectedKg).toLocaleString()} KG</p>
                    <p className="text-xs text-gray-400">{new Date(p.pickupDate).toLocaleDateString()}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
