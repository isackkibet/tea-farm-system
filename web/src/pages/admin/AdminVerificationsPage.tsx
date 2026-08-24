import { useCallback, useEffect, useState } from 'react';
import { farmerService } from '../../services/tealink';
import type { FarmerProfile } from '../../types';

type PendingFarmer = FarmerProfile & { id: string; name: string; phone: string };

export function AdminVerificationsPage() {
  const [farmers, setFarmers] = useState<PendingFarmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    farmerService
      .listPending()
      .then((res) => setFarmers(res.farmers))
      .catch(() => setError('Could not load pending verifications'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (farmerId: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await farmerService.setVerification(farmerId, status);
      load();
    } catch {
      setError('Could not update verification');
    }
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold">Farmer Verifications</h1>
      <p className="mt-1 text-sm text-gray-500">
        Review farmers waiting for account verification.
      </p>

      {error && <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : farmers.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No pending verifications. All caught up. ✓</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {farmers.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="font-semibold">{f.name}</p>
                <p className="text-sm text-gray-500">
                  {f.phone}
                  {f.farmName && ` · ${f.farmName}`}
                  {f.location && ` · ${f.location}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => decide(f.id, 'VERIFIED')}
                  className="rounded-lg bg-tea-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-tea-700"
                >
                  Verify
                </button>
                <button
                  onClick={() => decide(f.id, 'REJECTED')}
                  className="rounded-lg border border-red-200 px-4 py-1.5 text-sm text-red-600 hover:bg-red-50"
                >
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
