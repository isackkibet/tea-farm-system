import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api/client';

interface CollectionRequest {
  id: string;
  estimatedKg: string;
  requestedDate: string;
  status: string;
  location: string | null;
  createdAt: string;
  farmer: { id: string; name: string; phone: string; farmerProfile?: { farmName: string | null; location: string | null } | null };
  buyer: { id: string; name: string; phone: string };
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  ON_THE_WAY: 'bg-purple-100 text-purple-700',
  COLLECTED: 'bg-tea-100 text-tea-800',
  CANCELLED: 'bg-gray-200 text-gray-500',
};

export function BuyerCollectionRequestsPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  const load = () => {
    setLoading(true);
    const qs = filter ? `?status=${filter}` : '';
    api<{ items: CollectionRequest[] }>(`/requests${qs}`)
      .then((res) => setRequests(res.items))
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [filter]);

  const handleStatus = async (id: string, status: string) => {
    try {
      await api(`/requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      load();
    } catch { /* */ }
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Collection Requests</h1>
      <p className="mt-1 text-sm text-gray-500">Farmers requesting you to collect their tea.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <FilterBtn active={!filter} onClick={() => setFilter('')}>All</FilterBtn>
        <FilterBtn active={filter === 'PENDING'} onClick={() => setFilter('PENDING')}>Pending</FilterBtn>
        <FilterBtn active={filter === 'ACCEPTED'} onClick={() => setFilter('ACCEPTED')}>Accepted</FilterBtn>
        <FilterBtn active={filter === 'ON_THE_WAY'} onClick={() => setFilter('ON_THE_WAY')}>On the Way</FilterBtn>
        <FilterBtn active={filter === 'COLLECTED'} onClick={() => setFilter('COLLECTED')}>Collected</FilterBtn>
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : requests.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No collection requests found.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">{r.farmer.name}</h3>
                  <p className="text-sm text-gray-500">
                    {r.farmer.farmerProfile?.farmName ?? 'Farm'}
                    {r.farmer.farmerProfile?.location && ` · ${r.farmer.farmerProfile.location}`}
                  </p>
                  <p className="text-xs text-gray-400">{r.farmer.phone}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                <span className="font-semibold text-tea-700">{Number(r.estimatedKg)} KG</span>
                <span>Requested: {new Date(r.requestedDate).toLocaleDateString()}</span>
                {r.location && <span>📍 {r.location}</span>}
              </div>

              {r.status === 'PENDING' && (
                <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                  <button
                    onClick={() => handleStatus(r.id, 'ACCEPTED')}
                    className="rounded-lg bg-tea-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-tea-700"
                  >
                    Accept Request
                  </button>
                  <button
                    onClick={() => handleStatus(r.id, 'CANCELLED')}
                    className="rounded-lg border border-gray-300 px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Decline
                  </button>
                </div>
              )}

              {r.status === 'ACCEPTED' && (
                <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                  <button
                    onClick={() => handleStatus(r.id, 'ON_THE_WAY')}
                    className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Mark On the Way
                  </button>
                </div>
              )}

              {r.status === 'ON_THE_WAY' && (
                <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                  <button
                    onClick={() => handleStatus(r.id, 'COLLECTED')}
                    className="rounded-lg bg-tea-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-tea-700"
                  >
                    Mark Collected
                  </button>
                </div>
              )}

              {r.status === 'COLLECTED' && (
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <Link
                    to="/buyer/collections"
                    className="text-xs font-semibold text-tea-600 hover:underline"
                  >
                    View collection records →
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterBtn({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
      active ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
    }`}>
      {children}
    </button>
  );
}
