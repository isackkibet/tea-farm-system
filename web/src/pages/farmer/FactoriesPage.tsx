import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmService, factoryService } from '../../services/tealink';
import type { Farm, Factory } from '../../types';

export function FactoriesPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [factories, setFactories] = useState<Factory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '', location: '', pluckingPricePerKg: '', factoryPricePerKg: '', notes: '',
  });

  useEffect(() => {
    farmService.list().then((r) => {
      setFarms(r.farms);
      if (r.farms.length > 0) setSelectedFarm(r.farms[0]);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    setLoading(true);
    factoryService.list(selectedFarm.id)
      .then((r) => setFactories(r.factories))
      .catch(() => setFactories([]))
      .finally(() => setLoading(false));
  }, [selectedFarm]);

  const resetForm = () => {
    setForm({ name: '', location: '', pluckingPricePerKg: '', factoryPricePerKg: '', notes: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!selectedFarm || !form.name || !form.pluckingPricePerKg || !form.factoryPricePerKg) return;
    setSaving(true);
    try {
      if (editingId) {
        const res = await factoryService.update(editingId, {
          name: form.name,
          location: form.location || undefined,
          pluckingPricePerKg: Number(form.pluckingPricePerKg),
          factoryPricePerKg: Number(form.factoryPricePerKg),
          notes: form.notes || undefined,
        });
        setFactories((prev) => prev.map((f) => (f.id === editingId ? res.factory : f)));
      } else {
        const res = await factoryService.create({
          farmId: selectedFarm.id,
          name: form.name,
          location: form.location || undefined,
          pluckingPricePerKg: Number(form.pluckingPricePerKg),
          factoryPricePerKg: Number(form.factoryPricePerKg),
          notes: form.notes || undefined,
        });
        setFactories((prev) => [res.factory, ...prev]);
      }
      resetForm();
    } catch { /* silent */ } finally { setSaving(false); }
  };

  const handleEdit = (f: Factory) => {
    setForm({
      name: f.name, location: f.location ?? '',
      pluckingPricePerKg: f.pluckingPricePerKg, factoryPricePerKg: f.factoryPricePerKg,
      notes: f.notes ?? '',
    });
    setEditingId(f.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this factory?')) return;
    try { await factoryService.remove(id); setFactories((prev) => prev.filter((f) => f.id !== id)); } catch { /* silent */ }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Factory Prices</h1>
          <p className="text-sm text-gray-500">Manage factory destinations and pricing per KG</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>+ Add Factory</Button>
      </div>

      {farms.length > 1 && (
        <div className="flex gap-2">
          {farms.map((f) => (
            <button key={f.id} onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${selectedFarm?.id === f.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {f.name}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <Card>
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">{editingId ? 'Edit Factory' : 'Add Factory'}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Factory name (e.g. Kapkatet)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Plucking price/KG (Sh)" type="number" step="0.5" value={form.pluckingPricePerKg} onChange={(e) => setForm({ ...form, pluckingPricePerKg: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Factory price/KG (Sh)" type="number" step="0.5" value={form.factoryPricePerKg} onChange={(e) => setForm({ ...form, factoryPricePerKg: e.target.value })} />
              <input className="rounded-lg border px-3 py-2 text-sm sm:col-span-2" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            {form.pluckingPricePerKg && form.factoryPricePerKg && (
              <p className="text-sm text-green-700">
                Bonus per KG: Sh {(Number(form.factoryPricePerKg) - Number(form.pluckingPricePerKg)).toFixed(2)}
              </p>
            )}
            <div className="flex gap-2">
              <Button onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update' : 'Add'}</Button>
              <Button variant="outline" onClick={resetForm}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Factories" />
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : factories.length === 0 ? (
          <EmptyState icon="🏭" title="No factories yet" description="Add factory destinations with their prices" action={<Button onClick={() => setShowForm(true)}>Add Factory</Button>} />
        ) : (
          <div className="divide-y">
            {factories.map((f) => {
              const bonus = (Number(f.factoryPricePerKg) - Number(f.pluckingPricePerKg)).toFixed(2);
              return (
                <div key={f.id} className="flex items-center justify-between p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-800">{f.name}</span>
                      {f.active ? <Badge variant="green">Active</Badge> : <Badge variant="gray">Inactive</Badge>}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Pluck: Sh {Number(f.pluckingPricePerKg).toFixed(2)}/KG → Factory: Sh {Number(f.factoryPricePerKg).toFixed(2)}/KG
                      {f.location ? ` • ${f.location}` : ''}
                    </p>
                    <p className="text-xs text-green-600 font-medium mt-0.5">
                      Bonus: Sh {bonus}/KG ({f._count?.productions ?? 0} records)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(f)} className="text-xs text-tea-600 hover:underline">Edit</button>
                    <button onClick={() => handleDelete(f.id)} className="text-xs text-red-500 hover:underline">Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
