import { useEffect, useState } from 'react';
import { pluckerService } from '../../services/tealink';

interface Plucker {
  id: string;
  name: string;
  phone: string;
  experienceYears: number;
  dailyCapacityKg: string;
  location: string | null;
  available: boolean;
  rating: number;
  verified: boolean;
  distanceKm?: number | null;
}

export function FarmerPluckersPage() {
  const [pluckers, setPluckers] = useState<Plucker[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    pluckerService
      .list({ search: search || undefined })
      .then((res) => setPluckers(res.items))
      .catch(() => setPluckers([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search]);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Find Pluckers</h1>
      <p className="mt-1 text-sm text-gray-500">Browse available tea pluckers for your farm.</p>

      <div className="mt-4">
        <input
          type="text"
          placeholder="Search pluckers by name or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
        />
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : pluckers.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No pluckers found.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                {p.distanceKm !== null && p.distanceKm !== undefined && (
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
    </div>
  );
}
