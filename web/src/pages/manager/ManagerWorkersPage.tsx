import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmManagerService, farmWorkerService } from '../../services/tealink';
import type { FarmWorker } from '../../types';

interface ManagedFarm {
  id: string;
  name: string;
  location?: string | null;
  _count: { workers: number };
}

export function ManagerWorkersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [farms, setFarms] = useState<ManagedFarm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState(searchParams.get('farmId') || '');
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', role: 'PLUCKER', payPerKg: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    farmManagerService
      .myManagedFarms()
      .then((res) => {
        const farmList = res.farms.map((f) => ({
          id: f.farm.id,
          name: f.farm.name,
          location: f.farm.location,
          _count: f.farm._count,
        }));
        setFarms(farmList);
        const paramFarmId = searchParams.get('farmId');
        if (paramFarmId && farmList.some((f) => f.id === paramFarmId)) {
          setSelectedFarmId(paramFarmId);
        } else if (farmList.length > 0) {
          setSelectedFarmId(farmList[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFarmId) return;
    setLoading(true);
    farmWorkerService
      .list(selectedFarmId)
      .then((r) => setWorkers(r.workers))
      .catch(() => setWorkers([]))
      .finally(() => setLoading(false));
  }, [selectedFarmId]);

  const selectFarm = (farmId: string) => {
    setSelectedFarmId(farmId);
    setSearchParams({ farmId });
  };

  const addWorker = async () => {
    if (!selectedFarmId || !form.name) return;
    setSaving(true);
    try {
      const res = await farmWorkerService.create({
        farmId: selectedFarmId,
        name: form.name,
        phone: form.phone || undefined,
        role: form.role,
        payPerKg: form.payPerKg ? Number(form.payPerKg) : undefined,
      });
      setWorkers((prev) => [...prev, res.worker]);
      setForm({ name: '', phone: '', role: 'PLUCKER', payPerKg: '' });
      setShowForm(false);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (worker: FarmWorker) => {
    const newStatus = worker.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await farmWorkerService.update(worker.id, { status: newStatus });
      setWorkers((prev) => prev.map((w) => (w.id === worker.id ? res.worker : w)));
    } catch {
      // silent
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">👷 Farm Workers</h1>
          <p className="mt-1 text-sm text-gray-500">Manage workers on your assigned farms</p>
        </div>
        {selectedFarmId && (
          <Button onClick={() => setShowForm(!showForm)} size="md">
            {showForm ? 'Cancel' : '+ Add Worker'}
          </Button>
        )}
      </div>

      {/* Farm selector */}
      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button
              key={f.id}
              onClick={() => selectFarm(f.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarmId === f.id ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Add worker form */}
      {showForm && (
        <Card>
          <h3 className="mb-4 text-sm font-bold uppercase text-gray-500">Add New Worker</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-gray-600">Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                placeholder="John Kiptoo"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                placeholder="+254 7XX XXX XXX"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="PLUCKER">Plucker</option>
                <option value="SUPERVISOR">Supervisor</option>
                <option value="DRIVER">Driver</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600">Pay per KG (KSh)</label>
              <input
                type="number"
                value={form.payPerKg}
                onChange={(e) => setForm({ ...form, payPerKg: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                placeholder="5"
              />
            </div>
          </div>
          <div className="mt-4">
            <Button onClick={addWorker} disabled={saving || !form.name}>
              {saving ? 'Saving...' : 'Add Worker'}
            </Button>
          </div>
        </Card>
      )}

      {/* Workers list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : workers.length === 0 ? (
        <EmptyState
          icon="👷"
          title="No workers yet"
          description="Add workers to start tracking attendance and production."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {workers.map((w) => (
            <Card key={w.id}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">{w.name}</h3>
                  <p className="text-xs text-gray-400">
                    {w.phone ?? 'No phone'} · {w.role}
                  </p>
                </div>
                <Badge variant={w.status === 'ACTIVE' ? 'green' : 'gray'}>{w.status}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-emerald-50 p-2 text-center">
                  <p className="text-lg font-bold text-emerald-700">KSh {Number(w.payPerKg).toFixed(0)}</p>
                  <p className="text-[10px] text-emerald-600">per KG</p>
                </div>
                <div className="rounded-lg bg-blue-50 p-2 text-center">
                  <p className="text-lg font-bold text-blue-700">{w._count?.productions ?? 0}</p>
                  <p className="text-[10px] text-blue-600">records</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => toggleStatus(w)}
                  className="flex-1 rounded-lg border border-gray-200 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                >
                  {w.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
