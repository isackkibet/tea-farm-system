import { useEffect, useState } from 'react';
import { walletService } from '../../services/tealink';
import type { WalletEntry } from '../../types';

export function PluckerEarningsPage() {
  const [entries, setEntries] = useState<WalletEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    walletService.list()
      .then((res) => setEntries(res.entries))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  const totalCredited = entries
    .filter((e) => e.direction === 'CREDIT')
    .reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">My Earnings</h1>
      <p className="mt-1 text-sm text-gray-500">Track your payments from completed plucking jobs.</p>

      <div className="mt-4 rounded-xl border border-tea-200 bg-tea-50 p-5">
        <p className="text-sm font-semibold text-tea-700">Total Earned</p>
        <p className="text-2xl font-bold text-tea-800">KSh {totalCredited.toLocaleString()}</p>
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : entries.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No earnings yet. Complete jobs to start earning.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {entries.map((e) => (
                <tr key={e.id} className="bg-white">
                  <td className="whitespace-nowrap px-4 py-3">{new Date(e.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{e.description}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-500">{e.reference}</td>
                  <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${e.direction === 'CREDIT' ? 'text-tea-700' : 'text-red-600'}`}>
                    {e.direction === 'CREDIT' ? '+' : '-'}KSh {Number(e.amount).toLocaleString()}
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
