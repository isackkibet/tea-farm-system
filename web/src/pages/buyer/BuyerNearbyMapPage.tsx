import { useEffect, useState } from 'react';
import { NearbyMap, type MapMarker } from '../../components/NearbyMap';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { teaService, collectionRequestService } from '../../services/tealink';
import type { TeaAvailability } from '../../types';

export function BuyerNearbyMapPage() {
  const [items, setItems] = useState<TeaAvailability[]>([]);
  const [selected, setSelected] = useState<TeaAvailability | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(50);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);

  const load = (lat?: number, lng?: number) => {
    setLoading(true);
    teaService
      .availableTea(lat !== undefined && lng !== undefined ? { lat, lng, radiusKm } : undefined)
      .then((res) => {
        setItems(res.items);
        if (res.items.length > 0 && !selected) setSelected(res.items[0]);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(coords?.lat, coords?.lng);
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

  const requestCollection = async (item: TeaAvailability) => {
    setRequestingId(item.id);
    try {
      await collectionRequestService.create({
        buyerId: item.farmerId,
        estimatedKg: Number(item.estimatedKg),
        requestedDate: new Date().toISOString().slice(0, 10),
        location: item.location ?? undefined,
      });
      setRequestSuccess(item.id);
      setTimeout(() => setRequestSuccess(null), 3000);
    } catch {
      // silent
    } finally {
      setRequestingId(null);
    }
  };

  const markers: MapMarker[] = items.map((item) => ({
    id: item.id,
    name: item.farmerName ?? 'Farmer',
    subtitle: `${item.farmName ?? 'Farm'} · ${Number(item.estimatedKg)} KG`,
    distance: item.distanceKm,
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
    icon: '🌱',
    color: item.id === selected?.id ? '#16a34a' : '#22c55e',
    verified: item.verified,
    selected: item.id === selected?.id,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">🗺️ Tea Near Me</h1>
        <p className="mt-1 text-sm text-gray-500">
          Discover fresh tea from nearby farmers on the map
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <Button onClick={useMyLocation} variant="secondary" size="sm">
          {locating ? '⏳ Locating...' : coords ? '📍 Location set' : '📍 Use my location'}
        </Button>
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
                <option key={r} value={r}>{r} km</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Map + Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Map View */}
        <div className="lg:col-span-2">
          <NearbyMap
            markers={markers}
            center={coords ?? undefined}
            loading={loading}
            onSelect={(m) => {
              const item = items.find((i) => i.id === m.id);
              if (item) setSelected(item);
            }}
          />
        </div>

        {/* Farmer Details Sidebar */}
        <div className="space-y-4">
          {selected ? (
            <Card>
              <div className="space-y-4">
                {/* Farmer info */}
                <div className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-tea-100 text-2xl">
                    🌱
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-gray-900">
                    {selected.farmerName ?? 'Farmer'}
                  </h3>
                  {selected.farmName && (
                    <p className="text-sm text-gray-500">{selected.farmName}</p>
                  )}
                  {selected.location && (
                    <p className="mt-1 text-xs text-gray-400">📍 {selected.location}</p>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-tea-50 p-3 text-center">
                    <p className="text-xl font-bold text-tea-700">{Number(selected.estimatedKg)}</p>
                    <p className="text-xs text-tea-600">KG Available</p>
                  </div>
                  <div className="rounded-xl bg-blue-50 p-3 text-center">
                    <p className="text-xl font-bold text-blue-700">
                      {selected.distanceKm != null ? `${selected.distanceKm}` : '—'}
                    </p>
                    <p className="text-xs text-blue-600">KM Away</p>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2">
                  <Badge variant={selected.status === 'AVAILABLE' ? 'green' : 'amber'}>
                    {selected.status}
                  </Badge>
                  {selected.verified && <Badge variant="green">✓ Verified</Badge>}
                  <Badge variant="gray">
                    📅 {new Date(selected.availableDate).toLocaleDateString()}
                  </Badge>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  <Button
                    onClick={() => requestCollection(selected)}
                    fullWidth
                    disabled={requestingId === selected.id || requestSuccess === selected.id}
                  >
                    {requestSuccess === selected.id
                      ? '✅ Request Sent!'
                      : requestingId === selected.id
                        ? '⏳ Sending...'
                        : '📥 Request Collection'}
                  </Button>
                  {selected.latitude && selected.longitude && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full rounded-lg border border-gray-300 bg-white py-2.5 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      🗺️ Get Directions
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon="🌱"
                title="Select a farmer"
                description="Click a marker on the map to see farmer details"
              />
            </Card>
          )}

          {/* Farmer List */}
          <Card>
            <CardHeader
              title="Nearby Farmers"
              subtitle={`${items.length} found`}
            />
            <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => setSelected(item)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors ${
                      selected?.id === item.id
                        ? 'bg-tea-50 text-tea-700'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium">{item.farmerName}</p>
                      <p className="text-xs text-gray-400">
                        {Number(item.estimatedKg)} KG · {item.distanceKm != null ? `${item.distanceKm} km` : ''}
                      </p>
                    </div>
                    {item.verified && <span className="text-xs text-green-600">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
