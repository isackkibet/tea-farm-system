import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { paymentService } from '../../services/tealink';
import type { Payment, PaymentSummary } from '../../types';

const STATUS_STYLE: Record<Payment['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  SUCCESS: 'bg-tea-100 text-tea-800',
  FAILED: 'bg-red-100 text-red-600',
  CANCELLED: 'bg-gray-200 text-gray-500',
};

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<PaymentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<{ status?: string; direction?: string }>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [retrying, setRetrying] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    paymentService
      .list({ ...filter, page })
      .then((res) => {
        setPayments(res.items);
        setSummary(res.summary.byStatus);
        setTotalPages(res.pagination.pages);
      })
      .catch(() => {
        setPayments([]);
        setSummary([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setPage(1);
  }, [filter]);

  useEffect(load, [filter, page]);

  const handleRetry = async (id: string) => {
    setRetrying(id);
    try {
      await paymentService.retry(id);
      load();
    } catch {
      // handled by UI
    } finally {
      setRetrying(null);
    }
  };

  const totalVolume = summary.reduce((s, r) => s + r.totalAmount, 0);
  const totalTransactions = summary.reduce((s, r) => s + r.count, 0);
  const successCount = summary.find((s) => s.status === 'SUCCESS')?.count ?? 0;
  const failedCount = summary.find((s) => s.status === 'FAILED')?.count ?? 0;
  const successRate = totalTransactions > 0 ? ((successCount / totalTransactions) * 100).toFixed(1) : '0';

  return (
    <div>
      <h1 className="text-2xl font-bold">Payment Analytics</h1>
      <p className="mt-1 text-sm text-gray-500">
        Monitor all <span className="font-semibold text-tea-700">Paystack M-PESA</span> transactions across the platform.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Transactions" value={String(totalTransactions)} sub="All time" color="teal" />
        <StatCard label="Total Volume" value={`KSh ${totalVolume.toLocaleString()}`} sub="All time" color="blue" />
        <StatCard label="Success Rate" value={`${successRate}%`} sub={`${successCount} of ${totalTransactions}`} color="green" />
        <StatCard label="Failed" value={String(failedCount)} sub="Needs attention" color="red" />
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-bold">Filter</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <FilterBtn active={!filter.status} onClick={() => setFilter((f) => ({ ...f, status: undefined }))}>All</FilterBtn>
          <FilterBtn active={filter.status === 'SUCCESS'} onClick={() => setFilter((f) => ({ ...f, status: 'SUCCESS' }))}>Success</FilterBtn>
          <FilterBtn active={filter.status === 'PENDING'} onClick={() => setFilter((f) => ({ ...f, status: 'PENDING' }))}>Pending</FilterBtn>
          <FilterBtn active={filter.status === 'PROCESSING'} onClick={() => setFilter((f) => ({ ...f, status: 'PROCESSING' }))}>Processing</FilterBtn>
          <FilterBtn active={filter.status === 'FAILED'} onClick={() => setFilter((f) => ({ ...f, status: 'FAILED' }))}>Failed</FilterBtn>
          <span className="mx-1 border-r border-gray-200" />
          <FilterBtn active={!filter.direction} onClick={() => setFilter((f) => ({ ...f, direction: undefined }))}>All Types</FilterBtn>
          <FilterBtn active={filter.direction === 'INCOMING'} onClick={() => setFilter((f) => ({ ...f, direction: 'INCOMING' }))}>Incoming</FilterBtn>
          <FilterBtn active={filter.direction === 'OUTGOING'} onClick={() => setFilter((f) => ({ ...f, direction: 'OUTGOING' }))}>Outgoing</FilterBtn>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-tea-200 border-t-tea-600" />
        </div>
      ) : payments.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No payments match your filters.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Initiator</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => (
                  <tr key={p.id} className="bg-white">
                    <td className="whitespace-nowrap px-4 py-3">
                      {new Date(p.initiatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        p.direction === 'INCOMING' ? 'bg-tea-100 text-tea-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {p.direction === 'INCOMING' ? 'STK Push' : 'Payout'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">{p.initiator?.name ?? 'System'}</td>
                    <td className="px-4 py-3 text-sm">{p.recipientUser?.name ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                      KSh {Number(p.amount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[p.status]}`}>
                          {p.status}
                        </span>
                        <span className="rounded bg-tea-100 px-1.5 py-0.5 text-[10px] font-bold text-tea-700">Paystack</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link to={`/dashboard/payments/${p.id}`} className="text-xs font-semibold text-tea-600 hover:underline">
                          Details
                        </Link>
                        {p.status === 'SUCCESS' && (
                          <Link to={`/dashboard/payments/${p.id}/receipt`} className="text-xs font-semibold text-blue-600 hover:underline">
                            Receipt
                          </Link>
                        )}
                        {p.status === 'FAILED' && (
                          <button
                            onClick={() => handleRetry(p.id)}
                            disabled={retrying === p.id}
                            className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700 hover:bg-amber-200 disabled:opacity-50"
                          >
                            {retrying === p.id ? 'Retrying...' : 'Retry'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  const colorMap: Record<string, string> = {
    teal: 'bg-tea-50 text-tea-700',
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${colorMap[color] ?? 'text-gray-900'}`}>{value}</p>
      <p className="text-xs text-gray-400">{sub}</p>
    </div>
  );
}

function FilterBtn({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
        active ? 'bg-tea-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      {children}
    </button>
  );
}
