import { useEffect, useState } from 'react';
import { collectionService } from '../../services/tealink';
import type { Collection } from '../../types';

const PAY_STYLE: Record<Collection['paymentStatus'], string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  SUCCESS: 'bg-tea-100 text-tea-800',
  FAILED: 'bg-red-100 text-red-600',
  CANCELLED: 'bg-gray-200 text-gray-500',
};

export function FarmerCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [totals, setTotals] = useState({ weightKg: 0, grossAmount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    collectionService
      .list()
      .then((res) => {
        setCollections(res.items);
        setTotals(res.totals);
      })
      .catch(() => setCollections([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">My Collections</h1>
      <p className="mt-1 text-sm text-gray-500">
        Tea you have sold and payment status via <span className="font-semibold text-tea-700">Paystack M-PESA</span>.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Total Sold</p>
          <p className="text-2xl font-bold">{totals.weightKg} KG</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Total Value</p>
          <p className="text-2xl font-bold">KSh {totals.grossAmount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Pending Payment</p>
          <p className="text-2xl font-bold text-amber-600">
            {collections.filter((c) => c.paymentStatus === 'PENDING' && c.collectionStatus !== 'CANCELLED').length}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : collections.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No collections recorded yet.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3 text-right">KG</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {collections.map((c) => (
                <tr key={c.id} className="bg-white">
                  <td className="whitespace-nowrap px-4 py-3">
                    {new Date(c.collectionDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 font-medium">{c.buyer.name}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
