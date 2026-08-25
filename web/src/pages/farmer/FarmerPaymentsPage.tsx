import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { paymentService } from '../../services/tealink';
import type { Payment } from '../../types';

const STATUS_STYLE: Record<Payment['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  SUCCESS: 'bg-tea-100 text-tea-800',
  FAILED: 'bg-red-100 text-red-600',
  CANCELLED: 'bg-gray-200 text-gray-500',
};

export function FarmerPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    paymentService
      .list()
      .then((res) => setPayments(res.items))
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  }, []);

  const totalReceived = payments
    .filter((p) => p.status === 'SUCCESS' && p.direction === 'OUTGOING')
    .reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">My Payments</h1>
      <p className="mt-1 text-sm text-gray-500">
        Payments received via <span className="font-semibold text-tea-700">Paystack M-PESA</span>.
      </p>

      <div className="mt-4 rounded-xl border border-tea-200 bg-tea-50 p-5">
        <p className="text-sm font-semibold text-tea-700">Total Received</p>
        <p className="text-2xl font-bold text-tea-800">KSh {totalReceived.toLocaleString()}</p>
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : payments.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No payments yet. Payments appear when buyers pay you.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payments.map((p) => (
                <tr key={p.id} className="bg-white">
                  <td className="whitespace-nowrap px-4 py-3">{new Date(p.initiatedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      p.direction === 'INCOMING' ? 'bg-tea-100 text-tea-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {p.direction === 'INCOMING' ? 'STK Push' : 'Payout'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">KSh {Number(p.amount).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[p.status]}`}>{p.status}</span>
                      <span className="rounded bg-tea-100 px-1.5 py-0.5 text-[10px] font-bold text-tea-700">Paystack</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-500">{p.providerReference}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {p.status === 'SUCCESS' && (
                      <Link to={`/farmer/payments/${p.id}/receipt`} className="text-xs font-semibold text-blue-600 hover:underline">
                        Receipt
                      </Link>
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
