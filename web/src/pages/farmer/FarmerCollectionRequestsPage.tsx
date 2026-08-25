import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { farmerService } from '../../services/tealink';

interface CollectionRequest {
  id: string;
  estimatedKg: string;
  requestedDate: string;
  status: string;
  location: string | null;
  createdAt: string;
  farmer: { id: string; name: string; phone: string };
  buyer: { id: string; name: string; phone: string };
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  ON_THE_WAY: 'bg-purple-100 text-purple-700',
  COLLECTED: 'bg-tea-100 text-tea-800',
  CANCELLED: 'bg-gray-200 text-gray-500',
};

export function FarmerCollectionRequestsPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [buyers, setBuyers] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState({ buyerId: '', estimatedKg: '', requestedDate: '', location: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    api<{ items: CollectionRequest[] }>('/requests')
      .then((res) => setRequests(res.items))
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    farmerService.listFarmers().then(() => {}).catch(() => {});
    api<{ users: { id: string; name: string }[] }>('/users?role=BUYER&limit=100')
      .then((res) => setBuyers(res.users))
      .catch(() => setBuyers([]));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api('/requests', {
        method: 'POST',
        body: JSON.stringify({
          buyerId: form.buyerId,
          estimatedKg: Number(form.estimatedKg),
          requestedDate: form.requestedDate,
          location: form.location || undefined,
        }),
      });
      setForm({ buyerId: '', estimatedKg: '', requestedDate: '', location: '' });
      setShowForm(false);
      load();
    } catch (err: any) {
      setError(err.message || 'Failed to create request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('Cancel this collection request?')) return;
    try {
      await api(`/requests/${id}/cancel`, { method: 'PATCH' });
      load();
    } catch { /* */ }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Collection Requests</h1>
          <p className="mt-1 text-sm text-gray-500">Request buyers to come collect your tea.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700"
        >
          {showForm ? 'Cancel' : '+ New Request'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
          {error && <div className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Buyer</label>
              <select
                required
                value={form.buyerId}
                onChange={(e) => setForm({ ...form, buyerId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Select buyer</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Estimated KG</label>
              <input
                required
                type="number"
                min="1"
                value={form.estimatedKg}
                onChange={(e) => setForm({ ...form, estimatedKg: e.target.value })}
                placeholder="120"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Requested Date</label>
              <input
                required
                type="date"
                value={form.requestedDate}
                onChange={(e) => setForm({ ...form, requestedDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Location (optional)</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Farm location"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Send Request'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : requests.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No collection requests yet.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">Buyer: {r.buyer.name}</h3>
                  <p className="text-sm text-gray-500">{r.buyer.phone}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                <span>{Number(r.estimatedKg)} KG</span>
                <span>{new Date(r.requestedDate).toLocaleDateString()}</span>
                {r.location && <span>📍 {r.location}</span>}
              </div>
              {r.status === 'PENDING' && (
                <button
                  onClick={() => handleCancel(r.id)}
                  className="mt-3 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
