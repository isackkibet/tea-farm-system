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

export function BuyerPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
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
        setTotalPages(res.pagination.pages);
      })
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { setPage(1); }, [filter]);
  useEffect(load, [filter, page]);

  const handleRetry = async (id: string) => {
    setRetrying(id);
    try {
      await paymentService.retry(id);
      load();
    } catch { /* */ } finally {
      setRetrying(null);
    }
  };

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Payment History</h1>
      <p className="mt-1 text-sm text-gray-500">
        All transactions processed via <span className="font-semibold text-tea-700">Paystack M-PESA</span>.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <FilterBtn active={!filter.status} onClick={() => setFilter((f) => ({ ...f, status: undefined }))}>All</FilterBtn>
        <FilterBtn active={filter.status === 'SUCCESS'} onClick={() => setFilter((f) => ({ ...f, status: 'SUCCESS' }))}>Success</FilterBtn>
        <FilterBtn active={filter.status === 'PENDING'} onClick={() => setFilter((f) => ({ ...f, status: 'PENDING' }))}>Pending</FilterBtn>
        <FilterBtn active={filter.status === 'FAILED'} onClick={() => setFilter((f) => ({ ...f, status: 'FAILED' }))}>Failed</FilterBtn>
        <span className="mx-1 border-r border-gray-200" />
        <FilterBtn active={!filter.direction} onClick={() => setFilter((f) => ({ ...f, direction: undefined }))}>All Types</FilterBtn>
        <FilterBtn active={filter.direction === 'INCOMING'} onClick={() => setFilter((f) => ({ ...f, direction: 'INCOMING' }))}>Incoming</FilterBtn>
        <FilterBtn active={filter.direction === 'OUTGOING'} onClick={() => setFilter((f) => ({ ...f, direction: 'OUTGOING' }))}>Outgoing</FilterBtn>
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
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
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reference</th>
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
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-500">
                      {p.providerReference}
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
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40">
                Prev
              </button>
              <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40">
                Next
              </button>
            </div>
          )}
        </>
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
