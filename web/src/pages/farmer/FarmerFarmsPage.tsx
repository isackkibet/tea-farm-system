import { useEffect, useState } from 'react';
import { ApiRequestError } from '../../api/client';
import { farmService } from '../../services/tealink';
import type { Farm } from '../../types';

export function FarmerFarmsPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', location: '', sizeAcres: '', teaVariety: '' });
  const [latitude, setLatitude] = useState<string>('');
  const [longitude, setLongitude] = useState<string>('');
  const [locating, setLocating] = useState(false);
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

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setError('Could not get your location');
        setLocating(false);
      },
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await farmService.create({
        name: form.name,
        location: form.location,
        sizeAcres: form.sizeAcres ? Number(form.sizeAcres) : undefined,
        latitude: latitude ? Number(latitude) : undefined,
        longitude: longitude ? Number(longitude) : undefined,
        teaVariety: form.teaVariety || undefined,
      });
      setForm({ name: '', location: '', sizeAcres: '', teaVariety: '' });
      setLatitude('');
      setLongitude('');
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
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">📍 Location Coordinates</span>
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locating}
                className="rounded-lg border border-tea-300 bg-tea-50 px-3 py-1 text-xs font-semibold text-tea-700 hover:bg-tea-100 disabled:opacity-50"
              >
                {locating ? '⏳ Locating...' : latitude ? '✅ Location captured' : '📍 Use my location'}
              </button>
            </div>
            <p className="mt-1 text-xs text-amber-600">
              ⚠️ Use the farm's GPS coordinates in Kenya, not your current location. You can enter them manually.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <input
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude (e.g. -0.3686)"
                type="number"
                step="any"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude (e.g. 35.2833)"
                type="number"
                step="any"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            {latitude && longitude && (
              <p className="mt-1 text-xs text-green-600">
                ✅ Farm will appear on the buyer map at {latitude}, {longitude}
              </p>
            )}
          </div>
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
                {farm.latitude && farm.longitude ? (
                  <p className="mt-1 text-xs text-green-600">✅ On map · {farm.latitude.toFixed(4)}, {farm.longitude.toFixed(4)}</p>
                ) : (
                  <p className="mt-1 text-xs text-amber-500">⚠️ No GPS — buyers can't see this on map</p>
                )}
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
