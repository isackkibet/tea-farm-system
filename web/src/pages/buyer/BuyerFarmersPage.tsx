import { useEffect, useState } from 'react';
import { farmerService } from '../../services/tealink';

interface Farmer {
  id: string;
  name: string;
  phone: string;
  farmName: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  farmSizeAcres: string | null;
  teaVariety: string | null;
  verificationStatus: string;
  availableKg: number;
  distanceKm?: number | null;
}

export function BuyerFarmersPage() {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    farmerService
      .listFarmers(search || undefined)
      .then((res) => setFarmers(res.farmers as Farmer[]))
      .catch(() => setFarmers([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search]);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Farmers</h1>
      <p className="mt-1 text-sm text-gray-500">Browse registered farmers and their available tea.</p>

      <div className="mt-4">
        <input
          type="text"
          placeholder="Search farmers by name, farm, or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
        />
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : farmers.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No farmers found.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {farmers.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="font-semibold">
                  {f.name}
                  {f.verificationStatus === 'VERIFIED' && (
                    <span className="ml-2 rounded-full bg-tea-100 px-2 py-0.5 text-xs font-semibold text-tea-800">
                      ✓ verified
                    </span>
                  )}
                </p>
                <p className="text-sm text-gray-500">
                  {f.farmName ?? 'Farm'}
                  {f.location && ` · ${f.location}`}
                  {f.farmSizeAcres && ` · ${f.farmSizeAcres} acres`}
                  {f.teaVariety && ` · ${f.teaVariety}`}
                </p>
                <p className="text-xs text-gray-400">{f.phone}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-tea-700">{f.availableKg} KG</p>
                <p className="text-xs text-gray-400">available</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
