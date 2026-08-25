import { useEffect, useState } from 'react';
import { NearbyMap, type MapMarker } from '../../components/NearbyMap';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { pluckerService } from '../../services/tealink';

interface Plucker {
  id: string;
  name: string;
  phone: string;
  experienceYears: number;
  dailyCapacityKg: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  available: boolean;
  rating: number;
  verified: boolean;
  distanceKm?: number | null;
}

export function FarmerPluckersPage() {
  const [pluckers, setPluckers] = useState<Plucker[]>([]);
  const [selected, setSelected] = useState<Plucker | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [view, setView] = useState<'map' | 'list'>('map');

  const load = () => {
    setLoading(true);
    pluckerService
      .list({ search: search || undefined, lat: coords?.lat, lng: coords?.lng })
      .then((res) => {
        setPluckers(res.items);
        if (res.items.length > 0 && !selected) setSelected(res.items[0]);
      })
      .catch(() => setPluckers([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, coords]);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
    );
  }, []);

  const markers: MapMarker[] = pluckers.map((p) => ({
    id: p.id,
    name: p.name,
    subtitle: `${p.experienceYears}yr exp · ${p.dailyCapacityKg} KG/day`,
    distance: p.distanceKm,
    latitude: p.latitude,
    longitude: p.longitude,
    icon: '👷',
    color: p.id === selected?.id ? '#f59e0b' : '#fbbf24',
    verified: p.verified,
    selected: p.id === selected?.id,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">🔍 Find Pluckers</h1>
          <p className="mt-1 text-sm text-gray-500">Browse available tea pluckers near your farm</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setView('map')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${view === 'map' ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            🗺️ Map
          </button>
          <button
            onClick={() => setView('list')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${view === 'list' ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            📋 List
          </button>
        </div>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search pluckers by name or location..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
      />

      {view === 'map' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <NearbyMap
              markers={markers}
              center={coords ?? undefined}
              loading={loading}
              onSelect={(m) => {
                const p = pluckers.find((pl) => pl.id === m.id);
                if (p) setSelected(p);
              }}
            />
          </div>
          <div className="space-y-4">
            {selected ? (
              <Card>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl">
                      👷
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-gray-900">{selected.name}</h3>
                    <p className="text-sm text-gray-500">{selected.phone}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-amber-50 p-3 text-center">
                      <p className="text-xl font-bold text-amber-700">{selected.experienceYears}</p>
                      <p className="text-xs text-amber-600">Years Exp</p>
                    </div>
                    <div className="rounded-xl bg-tea-50 p-3 text-center">
                      <p className="text-xl font-bold text-tea-700">{Number(selected.dailyCapacityKg)}</p>
                      <p className="text-xs text-tea-600">KG/Day</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={selected.available ? 'green' : 'gray'}>
                      {selected.available ? 'Available' : 'Busy'}
                    </Badge>
                    {selected.verified && <Badge variant="green">✓ Verified</Badge>}
                    <Badge variant="amber">⭐ {selected.rating.toFixed(1)}</Badge>
                    {selected.distanceKm != null && (
                      <Badge variant="blue">📍 {selected.distanceKm} km</Badge>
                    )}
                  </div>
                  <div className="space-y-2">
                    <a
                      href={`tel:${selected.phone}`}
                      className="block w-full rounded-lg bg-tea-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-tea-700"
                    >
                      📞 Contact
                    </a>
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
                <EmptyState icon="👷" title="Select a plucker" description="Click a marker on the map" />
              </Card>
            )}

            {/* Plucker list */}
            <Card>
              <CardHeader title="Nearby Pluckers" subtitle={`${pluckers.length} found`} />
              <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
                {pluckers.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setSelected(p)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors ${
                        selected?.id === p.id ? 'bg-amber-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-gray-400">
                          ⭐ {p.rating.toFixed(1)} · {p.experienceYears}yr
                          {p.distanceKm != null ? ` · ${p.distanceKm} km` : ''}
                        </p>
                      </div>
                      {p.available ? (
                        <span className="text-xs text-green-600">Available</span>
                      ) : (
                        <span className="text-xs text-gray-400">Busy</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      ) : (
        /* List view */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pluckers.map((p) => (
            <div key={p.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">{p.name}</h3>
                  <p className="text-xs text-gray-400">{p.phone}</p>
                </div>
                {p.available ? (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">Available</span>
                ) : (
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">Busy</span>
                )}
              </div>
              <div className="mt-3 space-y-1 text-sm text-gray-600">
                <p>Experience: {p.experienceYears} years</p>
                <p>Capacity: {p.dailyCapacityKg} KG/day</p>
                <p>Rating: {'⭐'.repeat(Math.round(p.rating))} {p.rating.toFixed(1)}</p>
                {p.location && <p className="text-xs text-gray-400">📍 {p.location}</p>}
                {p.distanceKm != null && p.distanceKm !== undefined && (
                  <p className="text-xs text-tea-600">{p.distanceKm} km away</p>
                )}
              </div>
              <a
                href={`tel:${p.phone}`}
                className="mt-4 block rounded-lg bg-tea-600 py-2 text-center text-sm font-semibold text-white hover:bg-tea-700"
              >
                Contact
              </a>
            </div>
          ))}
        </div>
      )}

      {pluckers.length === 0 && !loading && (
        <EmptyState icon="👷" title="No pluckers found" description="Try adjusting your search or check back later." />
      )}
    </div>
  );
}
