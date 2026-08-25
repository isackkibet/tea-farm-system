import { useEffect, useState } from 'react';
import { ApiRequestError } from '../../api/client';
import { collectionService, farmerService } from '../../services/tealink';
import type { Collection } from '../../types';

const PAY_STYLE: Record<Collection['paymentStatus'], string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  SUCCESS: 'bg-tea-100 text-tea-800',
  FAILED: 'bg-red-100 text-red-600',
  CANCELLED: 'bg-gray-200 text-gray-500',
};

export function BuyerCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [farmers, setFarmers] = useState<{ id: string; name: string }[]>([]);
  const [totals, setTotals] = useState({ weightKg: 0, grossAmount: 0 });
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ 
    farmerId: '', 
    weightKg: '', 
    pricePerKg: '26', 
    notes: '',
    paymentMode: 'paystack_mpesa' as 'paystack_mpesa'
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      collectionService.list(),
      farmerService.listFarmers(),
    ])
      .then(([colRes, fRes]) => {
        setCollections(colRes.items);
        setTotals(colRes.totals);
        setFarmers(fRes.farmers.map((f) => ({ id: f.id, name: f.name })));
      })
      .catch(() => setError('Could not load data'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const gross = form.weightKg && form.pricePerKg
    ? (Number(form.weightKg) * Number(form.pricePerKg)).toFixed(0)
    : '0';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await collectionService.create({
        farmerId: form.farmerId,
        weightKg: Number(form.weightKg),
        pricePerKg: Number(form.pricePerKg),
      });
      setForm({ ...form, weightKg: '', notes: '' });
      load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not record collection');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    await collectionService.cancel(id).catch(() => setError('Could not cancel'));
    load();
  };

  const handlePay = async (collectionId: string) => {
    if (!window.confirm('Send M-PESA payout via Paystack to the farmer?')) return;
    try {
      const { payment } = await import('../../api/client').then((m) =>
        m.api<{ payment: { id: string } }>('/payments/farmer', {
          method: 'POST',
          body: JSON.stringify({ teaCollectionId: collectionId }),
        }),
      );
      window.alert(`Paystack payment initiated (ID: ${payment.id.slice(-8)})`);
      load();
    } catch (err) {
      window.alert(err instanceof ApiRequestError ? err.message : 'Payment failed');
    }
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Tea Collections</h1>
      <p className="mt-1 text-sm text-gray-500">
        Record what you buy, track payments, and send payouts via <span className="font-semibold text-tea-700">Paystack M-PESA</span>.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Total Tea</p>
          <p className="text-2xl font-bold">{totals.weightKg} KG</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Total Spent</p>
          <p className="text-2xl font-bold">KSh {totals.grossAmount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Pending Payouts</p>
          <p className="text-2xl font-bold text-amber-600">
            {collections.filter((c) => c.paymentStatus === 'PENDING' && c.collectionStatus !== 'CANCELLED').length}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Record a collection</h2>
        {error && <div className="mt-2 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Farmer</label>
            <select
              required
              value={form.farmerId}
              onChange={(e) => setForm((f) => ({ ...f, farmerId: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">Select farmer</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Weight (KG)</label>
            <input
              required
              type="number"
              min="0.5"
              step="0.5"
              value={form.weightKg}
              onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
              placeholder="80"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Price per KG (KSh)</label>
            <input
              required
              type="number"
              min="1"
              step="1"
              value={form.pricePerKg}
              onChange={(e) => setForm((f) => ({ ...f, pricePerKg: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-lg font-bold text-tea-700">KSh {Number(gross).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-tea-50 px-3 py-2">
              <span className="text-xs font-semibold text-tea-700">Paystack M-PESA</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-tea-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Record'}
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : collections.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No collections yet. Record your first above.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3 text-right">KG</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {collections.map((c) => (
                <tr key={c.id} className="bg-white">
                  <td className="whitespace-nowrap px-4 py-3">
                    {new Date(c.collectionDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 font-medium">{c.farmer.name}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{Number(c.weightKg)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">KSh {Number(c.pricePerKg)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                    KSh {Number(c.grossAmount).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${PAY_STYLE[c.paymentStatus]}`}>
                        {c.paymentStatus}
                      </span>
                      <span className="rounded bg-tea-100 px-1.5 py-0.5 text-[10px] font-bold text-tea-700">
                        Paystack
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {c.paymentStatus === 'PENDING' && c.collectionStatus !== 'CANCELLED' && (
                      <button
                        onClick={() => handlePay(c.id)}
                        className="rounded-lg bg-tea-600 px-3 py-1 text-xs font-semibold text-white hover:bg-tea-700"
                      >
                        Pay farmer
                      </button>
                    )}
                    {c.paymentStatus === 'PENDING' && (
                      <button
                        onClick={() => handleCancel(c.id)}
                        className="ml-2 rounded-lg border border-red-200 px-3 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
