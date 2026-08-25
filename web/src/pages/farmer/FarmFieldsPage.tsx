import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { FarmMap } from '../../components/FarmMap';
import { farmService, farmFieldService } from '../../services/tealink';
import type { Farm, FarmField } from '../../types';

export function FarmFieldsPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [fields, setFields] = useState<FarmField[]>([]);
  const [stats, setStats] = useState<{ totalFields: number; totalArea: number } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingField, setEditingField] = useState<FarmField | null>(null);
  const [form, setForm] = useState({ name: '', areaAcres: '', teaVariety: '', notes: '' });
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locating, setLocating] = useState(false);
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
      farmFieldService.stats(selectedFarm.id).then((r) => setStats({ totalFields: r.totalFields, totalArea: r.totalArea })),
    ]).catch(() => {});
  }, [selectedFarm]);

  const resetForm = () => {
    setForm({ name: '', areaAcres: '', teaVariety: '', notes: '' });
    setLatitude('');
    setLongitude('');
    setEditingField(null);
    setShowForm(false);
  };

  const startEdit = (field: FarmField) => {
    setEditingField(field);
    setForm({
      name: field.name,
      areaAcres: field.areaAcres ?? '',
      teaVariety: field.teaVariety ?? '',
      notes: field.notes ?? '',
    });
    setLatitude(field.latitude?.toString() ?? '');
    setLongitude(field.longitude?.toString() ?? '');
    setShowForm(true);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => setLocating(false),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarm || !form.name) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        areaAcres: form.areaAcres ? Number(form.areaAcres) : undefined,
        teaVariety: form.teaVariety || undefined,
        latitude: latitude ? Number(latitude) : undefined,
        longitude: longitude ? Number(longitude) : undefined,
        notes: form.notes || undefined,
      };

      if (editingField) {
        await farmFieldService.update(editingField.id, payload);
      } else {
        await farmFieldService.create({ ...payload, farmId: selectedFarm.id });
      }

      resetForm();
      const [fieldRes, statsRes] = await Promise.all([
        farmFieldService.list(selectedFarm.id),
        farmFieldService.stats(selectedFarm.id),
      ]);
      setFields(fieldRes.fields);
      setStats({ totalFields: statsRes.totalFields, totalArea: statsRes.totalArea });
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (fieldId: string) => {
    if (!selectedFarm) return;
    await farmFieldService.remove(fieldId).catch(() => {});
    const [fieldRes, statsRes] = await Promise.all([
      farmFieldService.list(selectedFarm.id),
      farmFieldService.stats(selectedFarm.id),
    ]);
    setFields(fieldRes.fields);
    setStats({ totalFields: statsRes.totalFields, totalArea: statsRes.totalArea });
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">🗺️ Farm Fields</h1>
          <p className="mt-1 text-sm text-gray-500">Manage individual fields within your farm</p>
        </div>
        {selectedFarm && (
          <Button onClick={() => { resetForm(); setShowForm(!showForm); }} size="md">
            {showForm ? 'Cancel' : '+ Add Field'}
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

      {selectedFarm && (
        <>
          {stats && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-tea-50 p-4 text-center">
                <p className="text-2xl font-bold text-tea-700">{stats.totalFields}</p>
                <p className="text-xs text-tea-600">Total Fields</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-4 text-center">
                <p className="text-2xl font-bold text-blue-700">{stats.totalArea.toFixed(1)}</p>
                <p className="text-xs text-blue-600">Total Acres</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-4 text-center">
                <p className="text-2xl font-bold text-amber-700">{selectedFarm.sizeAcres ?? '—'}</p>
                <p className="text-xs text-amber-600">Farm Size</p>
              </div>
            </div>
          )}

          <FarmMap farm={selectedFarm} fields={fields} height="350px" />

          {showForm && (
            <Card>
              <CardHeader title={editingField ? '✏️ Edit Field' : '➕ New Field'} />
              <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Field name (e.g. Field 1, North Slope)"
                  className="sm:col-span-2 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <input
                  value={form.areaAcres}
                  onChange={(e) => setForm((f) => ({ ...f, areaAcres: e.target.value }))}
                  placeholder="Area (acres)"
                  type="number"
                  step="0.1"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <input
                  value={form.teaVariety}
                  onChange={(e) => setForm((f) => ({ ...f, teaVariety: e.target.value }))}
                  placeholder="Tea variety"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <div className="sm:col-span-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-700">📍 Field Location</span>
                    <button
                      type="button"
                      onClick={useMyLocation}
                      disabled={locating}
                      className="rounded-lg border border-tea-300 bg-tea-50 px-3 py-1 text-xs font-semibold text-tea-700 hover:bg-tea-100 disabled:opacity-50"
                    >
                      {locating ? 'Locating...' : '📍 Use my location'}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-amber-600">Enter the GPS coordinates for this specific field.</p>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    <input
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="Latitude"
                      type="number"
                      step="any"
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <input
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="Longitude"
                      type="number"
                      step="any"
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Notes (optional)"
                  rows={2}
                  className="sm:col-span-2 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-tea-600 px-6 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editingField ? 'Update Field' : 'Create Field'}
                  </button>
                </div>
              </form>
            </Card>
          )}

          <Card>
            <CardHeader title="📋 Fields" subtitle={`${fields.length} field${fields.length !== 1 ? 's' : ''}`} />
            {fields.length === 0 ? (
              <EmptyState
                icon="🗺️"
                title="No fields yet"
                description="Add individual fields to track production by area."
              />
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.id} className="rounded-lg border border-gray-100 p-4 hover:border-tea-200 transition-colors">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-gray-900">{field.name}</p>
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-500">
                          {field.areaAcres && <span>📐 {field.areaAcres} acres</span>}
                          {field.teaVariety && <span>🍵 {field.teaVariety}</span>}
                          {field.latitude && field.longitude && (
                            <span className="text-green-600">📍 On map</span>
                          )}
                        </div>
                        <div className="mt-2 flex gap-3 text-xs text-gray-400">
                          {field._count && (
                            <>
                              <span>📊 {field._count.productions} records</span>
                              <span>🧪 {field._count.activities} activities</span>
                              <span>👷 {field._count.attendance} check-ins</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => startEdit(field)}
                          className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(field.id)}
                          className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
