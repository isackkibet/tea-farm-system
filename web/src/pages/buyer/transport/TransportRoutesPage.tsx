import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { routeService, farmService, driverService, vehicleService } from '../../../services/tealink';
import type { TransportRoute, Farm, TransportDriver, TransportVehicle } from '../../../types';

const STATUS_BADGE: Record<string, { label: string; variant: 'green' | 'blue' | 'amber' | 'red' | 'gray' | 'purple' }> = {
  PENDING: { label: 'Pending', variant: 'gray' },
  ASSIGNED: { label: 'Assigned', variant: 'blue' },
  ACCEPTED: { label: 'Accepted', variant: 'blue' },
  IN_PROGRESS: { label: 'In progress', variant: 'amber' },
  COMPLETED: { label: 'Completed', variant: 'green' },
  CANCELLED: { label: 'Cancelled', variant: 'red' },
};

interface StopForm { farmId: string; expectedKg: string; }

export function TransportRoutesPage() {
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [drivers, setDrivers] = useState<TransportDriver[]>([]);
  const [vehicles, setVehicles] = useState<TransportVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reassigning, setReassigning] = useState<TransportRoute | null>(null);
  const [form, setForm] = useState({
    name: '', destination: '', routeDate: '', driverId: '', vehicleId: '', notes: '',
    stops: [{ farmId: '', expectedKg: '' }] as StopForm[],
  });

  const refresh = () =>
    routeService.list().then((r) => setRoutes(r.routes)).catch(() => {});

  useEffect(() => {
    Promise.all([
      routeService.list().then((r) => setRoutes(r.routes)),
      farmService.list().then((r) => setFarms(r.farms)),
      driverService.list().then((r) => setDrivers(r.drivers)),
      vehicleService.list().then((r) => setVehicles(r.vehicles)),
    ]).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const addStop = () =>
    setForm({ ...form, stops: [...form.stops, { farmId: '', expectedKg: '' }] });

  const removeStop = (i: number) =>
    setForm({ ...form, stops: form.stops.filter((_, idx) => idx !== i) });

  const updateStop = (i: number, key: keyof StopForm, value: string) => {
    const stops = [...form.stops];
    stops[i] = { ...stops[i], [key]: value };
    setForm({ ...form, stops });
  };

  const handleCreate = async () => {
    const stops = form.stops.filter((s) => s.farmId && s.expectedKg);
    if (!form.name || !form.destination || !form.routeDate || stops.length === 0) return;
    setSaving(true);
    try {
      const res = await routeService.create({
        name: form.name,
        destination: form.destination,
        routeDate: new Date(form.routeDate).toISOString(),
        driverId: form.driverId || undefined,
        vehicleId: form.vehicleId || undefined,
        notes: form.notes || undefined,
        stops: stops.map((s) => ({ farmId: s.farmId, expectedKg: Number(s.expectedKg) })),
      });
      setRoutes((prev) => [res.route as TransportRoute, ...prev]);
      setForm({ name: '', destination: '', routeDate: '', driverId: '', vehicleId: '', notes: '', stops: [{ farmId: '', expectedKg: '' }] });
      setShowForm(false);
    } catch { /* silent */ } finally {
      setSaving(false);
    }
  };

  const handleReassign = async (routeId: string, driverId: string, vehicleId?: string) => {
    if (!driverId) return;
    setSaving(true);
    try {
      await routeService.assignDriver(routeId, driverId, vehicleId || undefined);
      setReassigning(null);
      await refresh();
    } catch { /* silent */ } finally {
      setSaving(false);
    }
  };

  const totalExpected = form.stops.reduce((sum, s) => sum + (Number(s.expectedKg) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/buyer/transport" className="text-sm text-tea-600 hover:underline">&larr; Transport</Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Routes</h1>
          <p className="text-sm text-gray-500">Group multiple farmer pickups for a driver and track lorry capacity live</p>
        </div>
        <Button onClick={() => setShowForm(true)}>+ New Route</Button>
      </div>

      {showForm && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Create Route</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Route name (e.g. Kiprono Mon Route)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Destination (factory)" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" type="datetime-local" value={form.routeDate} onChange={(e) => setForm({ ...form, routeDate: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <select className="rounded-lg border px-3 py-2 text-sm" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
                  <option value="">Select driver</option>
                  {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select className="rounded-lg border px-3 py-2 text-sm" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
                  <option value="">Select lorry</option>
                  {vehicles.map((v) => <option key={v.id} value={v.id}>{v.registration} ({v.capacityKg}kg)</option>)}
                </select>
              </div>
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Farmer Stops ({form.stops.length}) — total {totalExpected.toLocaleString()} kg</h4>
                <button type="button" onClick={addStop} className="text-xs font-medium text-tea-600 hover:underline">+ Add stop</button>
              </div>
              {form.stops.map((s, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
                  <select className="rounded-lg border px-3 py-2 text-sm" value={s.farmId} onChange={(e) => updateStop(i, 'farmId', e.target.value)}>
                    <option value="">Select farm</option>
                    {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                  <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Expected KG" type="number" value={s.expectedKg} onChange={(e) => updateStop(i, 'expectedKg', e.target.value)} />
                  <button type="button" onClick={() => removeStop(i)} className="rounded-lg border px-3 py-2 text-sm text-red-600 hover:bg-red-50">Remove</button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={saving}>
                {saving ? 'Creating…' : 'Create Route'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {reassigning && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Reassign "{reassigning.name}"</h3>
            <p className="text-xs text-gray-500">
              Live load: {reassigning.loadedKg.toLocaleString()} kg / {reassigning.capacityKg?.toLocaleString() ?? '—'} kg
              {reassigning.full && <span className="text-red-600 font-medium"> — LORRY FULL, reassign to the next driver with space</span>}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <select id="reassign-driver" className="rounded-lg border px-3 py-2 text-sm" defaultValue="">
                <option value="" disabled>Select driver</option>
                {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select id="reassign-vehicle" className="rounded-lg border px-3 py-2 text-sm" defaultValue="">
                <option value="">Keep current lorry</option>
                {vehicles.map((v) => <option key={v.id} value={v.id}>{v.registration} ({v.capacityKg}kg)</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setReassigning(null)}>Cancel</Button>
              <Button
                disabled={saving}
                onClick={() =>
                  handleReassign(
                    reassigning.id,
                    (document.getElementById('reassign-driver') as HTMLSelectElement)?.value,
                    (document.getElementById('reassign-vehicle') as HTMLSelectElement)?.value || undefined,
                  )
                }
              >
                {saving ? 'Reassigning…' : 'Reassign'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading routes…</p>
      ) : routes.length === 0 ? (
        <EmptyState icon="" title="No routes yet" description="Group multiple farmer pickups into a route to coordinate transport" action={<Button onClick={() => setShowForm(true)}>New Route</Button>} />
      ) : (
        <div className="space-y-4">
          {routes.map((r) => {
            const st = STATUS_BADGE[r.status] ?? STATUS_BADGE.PENDING;
            const pct = r.capacityKg ? Math.min(100, Math.round((r.loadedKg / r.capacityKg) * 100)) : 0;
            return (
              <Card key={r.id}>
                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-800">{r.name}</h3>
                        <Badge variant={st.variant}>{st.label}</Badge>
                        {r.full && r.status !== 'COMPLETED' && <Badge variant="red">Lorry Full</Badge>}
                      </div>
                      <p className="text-xs text-gray-500">
                        {r.destination} · {new Date(r.routeDate).toLocaleDateString()} · {r.stopsCount} stops
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.driver
                        ? <Badge variant="blue">{r.driver.name}</Badge>
                        : <Badge variant="gray">Unassigned</Badge>}
                      {r.status !== 'COMPLETED' && r.status !== 'CANCELLED' && (
                        <Button variant="ghost" onClick={() => setReassigning(r)}>Reassign</Button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span>Loaded {r.loadedKg.toLocaleString()} kg {r.capacityKg ? `/ ${r.capacityKg.toLocaleString()} kg` : ''}</span>
                      <span>{r.capacityKg ? `${r.remainingKg?.toLocaleString()} kg remaining` : 'No lorry'}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${r.full ? 'bg-red-500' : pct > 70 ? 'bg-amber-500' : 'bg-tea-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {r.pickups && r.pickups.length > 0 && (
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {r.pickups.map((p) => (
                        <Link key={p.id} to={`/buyer/transport/tracking/${p.id}`} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">
                          <span className="text-gray-700">{p.farm?.name ?? 'Farm'}</span>
                          <span className="text-xs text-gray-500">
                            {Number(p.expectedKg ?? 0).toLocaleString()} kg · {p.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
