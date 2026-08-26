import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { vehicleService } from '../../../services/tealink';
import type { TransportVehicle } from '../../../types';

export function TransportVehiclesPage() {
  const [vehicles, setVehicles] = useState<TransportVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    registration: '', vehicleType: 'LORRY', capacityKg: '', companyName: '', phone: '', notes: '',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    vehicleService.list()
      .then((r) => setVehicles(r.vehicles))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const resetForm = () => {
    setForm({ registration: '', vehicleType: 'LORRY', capacityKg: '', companyName: '', phone: '', notes: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!form.registration || !form.capacityKg) return;
    setSaving(true);
    try {
      if (editingId) {
        const res = await vehicleService.update(editingId, {
          registration: form.registration,
          vehicleType: form.vehicleType,
          capacityKg: Number(form.capacityKg),
          companyName: form.companyName || undefined,
          phone: form.phone || undefined,
          notes: form.notes || undefined,
        });
        setVehicles((prev) => prev.map((v) => (v.id === editingId ? res.vehicle : v)));
      } else {
        const res = await vehicleService.create({
          registration: form.registration,
          vehicleType: form.vehicleType,
          capacityKg: Number(form.capacityKg),
          companyName: form.companyName || undefined,
          phone: form.phone || undefined,
          notes: form.notes || undefined,
        });
        setVehicles((prev) => [res.vehicle, ...prev]);
      }
      resetForm();
    } catch { /* silent */ } finally {
      setSaving(false);
    }
  };

  const handleEdit = (v: TransportVehicle) => {
    setForm({
      registration: v.registration,
      vehicleType: v.vehicleType,
      capacityKg: v.capacityKg,
      companyName: v.companyName ?? '',
      phone: v.phone ?? '',
      notes: v.notes ?? '',
    });
    setEditingId(v.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this vehicle?')) return;
    try {
      await vehicleService.remove(id);
      setVehicles((prev) => prev.filter((v) => v.id !== id));
    } catch { /* silent */ }
  };

  const statusBadge = (s: string) => {
    const map: Record<string, { label: string; variant: 'green' | 'amber' | 'red' | 'gray' }> = {
      ACTIVE: { label: 'Active', variant: 'green' },
      INACTIVE: { label: 'Inactive', variant: 'gray' },
      MAINTENANCE: { label: 'Maintenance', variant: 'amber' },
    };
    const b = map[s] ?? map.ACTIVE;
    return <Badge variant={b.variant}>{b.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vehicles</h1>
          <p className="text-sm text-gray-500">Manage your fleet of lorries and transport vehicles</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>+ Add Vehicle</Button>
      </div>

      {showForm && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">{editingId ? 'Edit Vehicle' : 'Add Vehicle'}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Registration (e.g. KCA 123A)" value={form.registration} onChange={(e) => setForm({ ...form, registration: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Capacity (KG)" type="number" value={form.capacityKg} onChange={(e) => setForm({ ...form, capacityKg: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Vehicle type" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Company name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update' : 'Add'}</Button>
              <Button variant="outline" onClick={resetForm}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Fleet" />
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : vehicles.length === 0 ? (
          <EmptyState icon="🚚" title="No vehicles yet" description="Add your first lorry or transport vehicle" action={<Button onClick={() => setShowForm(true)}>Add Vehicle</Button>} />
        ) : (
          <div className="divide-y">
            {vehicles.map((v) => (
              <div key={v.id} className="flex items-center justify-between p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-800">{v.registration}</span>
                    {statusBadge(v.status)}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {Number(v.capacityKg).toLocaleString()} KG • {v.vehicleType}
                    {v.companyName ? ` • ${v.companyName}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEdit(v)} className="text-xs text-tea-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(v.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
