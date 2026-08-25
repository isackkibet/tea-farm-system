import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { farmService, farmFieldService, farmWorkerService, farmActivityService } from '../../services/tealink';
import type { Farm, FarmField, FarmWorker, FarmActivity, FarmActivityType } from '../../types';

const ACTIVITY_TYPES: { value: FarmActivityType; label: string; icon: string }[] = [
  { value: 'FERTILIZER', label: 'Fertilizer', icon: '🧪' },
  { value: 'SPRAYING', label: 'Spraying', icon: '💧' },
  { value: 'WEEDING', label: 'Weeding', icon: '🌿' },
  { value: 'PRUNING', label: 'Pruning', icon: '✂️' },
  { value: 'PLANTING', label: 'Planting', icon: '🌱' },
  { value: 'HARVESTING', label: 'Harvesting', icon: '🍵' },
  { value: 'SOIL_TREATMENT', label: 'Soil Treatment', icon: '🪴' },
  { value: 'MAINTENANCE', label: 'Maintenance', icon: '🔧' },
  { value: 'OTHER', label: 'Other', icon: '📋' },
];

const ACTIVITY_ICONS: Record<string, string> = Object.fromEntries(
  ACTIVITY_TYPES.map((t) => [t.value, t.icon])
);

const ACTIVITY_COLORS: Record<string, string> = {
  FERTILIZER: 'bg-blue-100 text-blue-700',
  SPRAYING: 'bg-cyan-100 text-cyan-700',
  WEEDING: 'bg-green-100 text-green-700',
  PRUNING: 'bg-yellow-100 text-yellow-700',
  PLANTING: 'bg-emerald-100 text-emerald-700',
  HARVESTING: 'bg-tea-100 text-tea-700',
  SOIL_TREATMENT: 'bg-amber-100 text-amber-700',
  MAINTENANCE: 'bg-gray-100 text-gray-700',
  OTHER: 'bg-purple-100 text-purple-700',
};

export function FarmActivitiesPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [fields, setFields] = useState<FarmField[]>([]);
  const [workers, setWorkers] = useState<FarmWorker[]>([]);
  const [activities, setActivities] = useState<FarmActivity[]>([]);
  const [summary, setSummary] = useState<{ totalActivities: number; totalCost: number; byType: Record<string, { count: number; totalCost: number }> } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<{
    fieldId: string; activityType: FarmActivityType; description: string;
    date: string; cost: string; workerIds: string[];
  }>({
    fieldId: '', activityType: 'FERTILIZER', description: '',
    date: new Date().toISOString().slice(0, 10), cost: '', workerIds: [],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    farmService.list()
      .then((res) => {
        setFarms(res.farms);
        if (res.farms.length > 0) setSelectedFarm(res.farms[0]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedFarm) return;
    Promise.all([
      farmFieldService.list(selectedFarm.id).then((r) => setFields(r.fields)),
      farmWorkerService.list(selectedFarm.id).then((r) => setWorkers(r.workers)),
      farmActivityService.list({ farmId: selectedFarm.id }).then((r) => setActivities(r.activities)),
      farmActivityService.summary(selectedFarm.id).then((s) => setSummary(s)).catch(() => {}),
    ]).catch(() => {});
  }, [selectedFarm]);

  const toggleWorker = (workerId: string) => {
    setForm((prev) => ({
      ...prev,
      workerIds: prev.workerIds.includes(workerId)
        ? prev.workerIds.filter((id) => id !== workerId)
        : [...prev.workerIds, workerId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarm) return;
    setSaving(true);
    try {
      await farmActivityService.create({
        farmId: selectedFarm.id,
        fieldId: form.fieldId || undefined,
        activityType: form.activityType,
        description: form.description || undefined,
        date: form.date,
        cost: form.cost ? Number(form.cost) : undefined,
        workerIds: form.workerIds.length > 0 ? form.workerIds : undefined,
      });

      const [actRes, sumRes] = await Promise.all([
        farmActivityService.list({ farmId: selectedFarm.id }),
        farmActivityService.summary(selectedFarm.id),
      ]);
      setActivities(actRes.activities);
      setSummary(sumRes);
      setShowForm(false);
      setForm({
        fieldId: '', activityType: 'FERTILIZER', description: '',
        date: new Date().toISOString().slice(0, 10), cost: '', workerIds: [],
      });
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (activityId: string) => {
    if (!selectedFarm) return;
    await farmActivityService.remove(activityId).catch(() => {});
    const [actRes, sumRes] = await Promise.all([
      farmActivityService.list({ farmId: selectedFarm.id }),
      farmActivityService.summary(selectedFarm.id),
    ]);
    setActivities(actRes.activities);
    setSummary(sumRes);
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">🧪 Farm Activities</h1>
          <p className="mt-1 text-sm text-gray-500">Record fertilizers, spraying, weeding, and more</p>
        </div>
        {selectedFarm && (
          <Button onClick={() => setShowForm(!showForm)} size="md">
            {showForm ? 'Cancel' : '+ Record Activity'}
          </Button>
        )}
      </div>

      {farms.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {farms.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFarm(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                selectedFarm?.id === f.id ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-tea-50 p-4 text-center">
            <p className="text-2xl font-bold text-tea-700">{summary.totalActivities}</p>
            <p className="text-xs text-tea-600">Total Activities</p>
          </div>
          <div className="rounded-xl bg-blue-50 p-4 text-center">
            <p className="text-2xl font-bold text-blue-700">KSh {summary.totalCost.toLocaleString()}</p>
            <p className="text-xs text-blue-600">Total Cost</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-4 text-center">
            <p className="text-2xl font-bold text-amber-700">{Object.keys(summary.byType).length}</p>
            <p className="text-xs text-amber-600">Activity Types</p>
          </div>
        </div>
      )}

      {summary && Object.keys(summary.byType).length > 0 && (
        <Card>
          <CardHeader title="📊 Activity Breakdown" />
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(summary.byType).map(([type, data]) => (
              <div key={type} className={`rounded-lg px-3 py-2 text-sm font-semibold ${ACTIVITY_COLORS[type] ?? 'bg-gray-100 text-gray-700'}`}>
                {ACTIVITY_ICONS[type] ?? '📋'} {type.replace(/_/g, ' ').toLowerCase()} — {data.count}
                {data.totalCost > 0 && ` · KSh ${data.totalCost.toLocaleString()}`}
              </div>
            ))}
          </div>
        </Card>
      )}

      {showForm && (
        <Card>
          <CardHeader title="📝 Record Activity" />
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Activity Type *</label>
                <select
                  value={form.activityType}
                  onChange={(e) => setForm((f) => ({ ...f, activityType: e.target.value as FarmActivityType }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Date *</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Field (optional)</label>
                <select
                  value={form.fieldId}
                  onChange={(e) => setForm((f) => ({ ...f, fieldId: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="">General (whole farm)</option>
                  {fields.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}{f.areaAcres ? ` (${f.areaAcres} acres)` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Cost (KSh, optional)</label>
                <input
                  type="number"
                  value={form.cost}
                  onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))}
                  placeholder="0"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">Description (optional)</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="e.g. Applied NPK fertilizer, 50kg per acre"
                rows={2}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-medium text-gray-500">Workers Involved (optional)</label>
              <div className="flex flex-wrap gap-2">
                {workers.filter((w) => w.status === 'ACTIVE').map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleWorker(w.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      form.workerIds.includes(w.id)
                        ? 'bg-tea-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-tea-600 px-6 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Record Activity'}
              </button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <CardHeader title="📋 Activity History" subtitle={`${activities.length} recorded`} />
        {activities.length === 0 ? (
          <EmptyState
            icon="🧪"
            title="No activities recorded"
            description="Record your first farm activity above."
          />
        ) : (
          <div className="mt-4 space-y-3">
            {activities.map((a) => (
              <div key={a.id} className="rounded-lg border border-gray-100 p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm ${ACTIVITY_COLORS[a.activityType] ?? 'bg-gray-100 text-gray-700'}`}>
                      {ACTIVITY_ICONS[a.activityType] ?? '📋'}
                    </span>
                    <div>
                      <p className="font-semibold text-gray-900">{a.activityType.replace(/_/g, ' ').toLowerCase()}</p>
                      {a.description && <p className="mt-0.5 text-sm text-gray-600">{a.description}</p>}
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-400">
                        <span>📅 {new Date(a.date).toLocaleDateString()}</span>
                        {a.field && <span>🗺️ {a.field.name}</span>}
                        {a.cost && Number(a.cost) > 0 && <span>💰 KSh {Number(a.cost).toLocaleString()}</span>}
                        {a.workers && a.workers.length > 0 && (
                          <span>👷 {a.workers.map((w) => w.worker.name).join(', ')}</span>
                        )}
                        {a.recordedBy && <span>👤 Recorded by {a.recordedBy.name}</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
