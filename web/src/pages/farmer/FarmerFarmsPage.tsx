import { useEffect, useState } from 'react';
import { ApiRequestError } from '../../api/client';
import { farmService } from '../../services/tealink';
import type { Farm } from '../../types';

export function FarmerFarmsPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', location: '', sizeAcres: '', teaVariety: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () =>
    farmService
      .list()
      .then((res) => setFarms(res.farms))
      .catch(() => setError('Could not load farms'))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await farmService.create({
        name: form.name,
        location: form.location,
        sizeAcres: form.sizeAcres ? Number(form.sizeAcres) : undefined,
        teaVariety: form.teaVariety || undefined,
      });
      setForm({ name: '', location: '', sizeAcres: '', teaVariety: '' });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not create farm');
    }
  };

  const handleDelete = async (id: string) => {
    await farmService.remove(id).catch(() => setError('Could not delete farm'));
    load();
  };

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Farms</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700"
        >
          {showForm ? 'Cancel' : '+ Add farm'}
        </button>
      </div>
      <p className="mt-1 text-sm text-gray-500">Register the plots you grow tea on.</p>

      {error && <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:grid-cols-2"
        >
          <input
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Farm name *"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            required
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            placeholder="Location *"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            value={form.sizeAcres}
            onChange={(e) => setForm((f) => ({ ...f, sizeAcres: e.target.value }))}
            placeholder="Size (acres)"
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
          <button
            type="submit"
            className="rounded-lg bg-tea-600 px-6 py-2 text-sm font-semibold text-white hover:bg-tea-700 sm:col-span-2 sm:w-auto sm:justify-self-end"
          >
            Save farm
          </button>
        </form>
      )}

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading farms...</p>
      ) : farms.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No farms yet. Add your first one above.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {farms.map((farm) => (
            <li
              key={farm.id}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="font-semibold">{farm.name}</p>
                <p className="text-sm text-gray-500">
                  📍 {farm.location}
                  {farm.sizeAcres && ` · ${farm.sizeAcres} acres`}
                  {farm.teaVariety && ` · ${farm.teaVariety}`}
                </p>
              </div>
              <button
                onClick={() => handleDelete(farm.id)}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
