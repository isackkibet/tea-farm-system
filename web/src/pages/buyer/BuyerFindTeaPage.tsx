import { useEffect, useState } from 'react';
import { teaService } from '../../services/tealink';
import type { TeaAvailability } from '../../types';

export function BuyerFindTeaPage() {
  const [items, setItems] = useState<TeaAvailability[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(50);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

  const load = (lat?: number, lng?: number) => {
    setLoading(true);
    teaService
      .availableTea(lat !== undefined && lng !== undefined ? { lat, lng, radiusKm } : undefined)
      .then((res) => setItems(res.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(coords?.lat, coords?.lng);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords, radiusKm]);

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
    );
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold">Find Tea Nearby</h1>
      <p className="mt-1 text-sm text-gray-500">
        Fresh availability declared by farmers, closest first when location is set.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <button
          onClick={useMyLocation}
          className="rounded-lg border border-tea-600 px-3 py-1.5 text-sm font-medium text-tea-700 hover:bg-tea-50"
        >
          {locating ? 'Locating...' : coords ? '📍 Location set' : '📍 Use my location'}
        </button>
        {coords && (
          <span className="text-xs text-gray-400">
            {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          </span>
        )}
        {coords && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Radius:
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
            >
              {[10, 25, 50, 100].map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading available tea...</p>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No tea available in this area right now.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="font-semibold">
                  {item.farmerName}
                  {item.verified && (
                    <span className="ml-2 rounded-full bg-tea-100 px-2 py-0.5 text-xs font-semibold text-tea-800">
                      ✓ verified
                    </span>
                  )}
                </p>
                <p className="text-sm text-gray-500">
                  {item.farmName ?? 'Farm'}
                  {item.location && ` · ${item.location}`}
                  {' · ready '}
                  {new Date(item.availableDate).toLocaleDateString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">{Number(item.estimatedKg)} KG</p>
                {item.distanceKm !== null && item.distanceKm !== undefined && (
                  <p className="text-xs text-gray-400">📍 {item.distanceKm} km away</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
