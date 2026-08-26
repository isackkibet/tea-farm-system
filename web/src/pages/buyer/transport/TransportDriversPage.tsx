import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { driverService } from '../../../services/tealink';
import type { TransportDriver } from '../../../types';

export function TransportDriversPage() {
  const [drivers, setDrivers] = useState<TransportDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', licenseNumber: '', companyName: '', notes: '' });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    driverService.list()
      .then((r) => setDrivers(r.drivers))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const resetForm = () => {
    setForm({ name: '', phone: '', licenseNumber: '', companyName: '', notes: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!form.name || !form.phone) return;
    setSaving(true);
    try {
      if (editingId) {
        const res = await driverService.update(editingId, {
          name: form.name, phone: form.phone,
          licenseNumber: form.licenseNumber || undefined,
          companyName: form.companyName || undefined,
          notes: form.notes || undefined,
        });
        setDrivers((prev) => prev.map((d) => (d.id === editingId ? res.driver : d)));
      } else {
        const res = await driverService.create({
          name: form.name, phone: form.phone,
          licenseNumber: form.licenseNumber || undefined,
          companyName: form.companyName || undefined,
          notes: form.notes || undefined,
        });
        setDrivers((prev) => [res.driver, ...prev]);
      }
      resetForm();
    } catch { /* silent */ } finally {
      setSaving(false);
    }
  };

  const handleEdit = (d: TransportDriver) => {
    setForm({
      name: d.name, phone: d.phone,
      licenseNumber: d.licenseNumber ?? '',
      companyName: d.companyName ?? '',
      notes: d.notes ?? '',
    });
    setEditingId(d.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this driver?')) return;
    try {
      await driverService.remove(id);
      setDrivers((prev) => prev.filter((d) => d.id !== id));
    } catch { /* silent */ }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Drivers</h1>
          <p className="text-sm text-gray-500">Manage your transport drivers</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>+ Add Driver</Button>
      </div>

      {showForm && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">{editingId ? 'Edit Driver' : 'Add Driver'}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Driver name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="License number" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Company name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update' : 'Add'}</Button>
              <Button variant="outline" onClick={resetForm}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Driver List" />
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : drivers.length === 0 ? (
          <EmptyState icon="👨‍✈️" title="No drivers yet" description="Add your first transport driver" action={<Button onClick={() => setShowForm(true)}>Add Driver</Button>} />
        ) : (
          <div className="divide-y">
            {drivers.map((d) => (
              <div key={d.id} className="flex items-center justify-between p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-800">{d.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {d.phone}
                    {d.licenseNumber ? ` • License: ${d.licenseNumber}` : ''}
                    {d.companyName ? ` • ${d.companyName}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className="text-xs text-gray-400">{d._count?.pickups ?? 0} pickups</span>
                  <button onClick={() => handleEdit(d)} className="text-xs text-tea-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(d.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
