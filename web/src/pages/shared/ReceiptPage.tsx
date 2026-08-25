import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import { paymentService } from '../../services/tealink';
import type { Receipt as ReceiptType } from '../../types';

export function ReceiptPage() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState<ReceiptType | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    paymentService
      .receipt(id)
      .then((res) => setReceipt(res.receipt))
      .catch((err) => setError(err.message || 'Failed to load receipt'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-tea-200 border-t-tea-600" />
          <p className="mt-3 text-sm text-gray-500">Loading receipt...</p>
        </div>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="max-w-lg">
        <h1 className="text-2xl font-bold">Receipt</h1>
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-600">{error || 'Receipt not available'}</p>
        </div>
        <Link to="/dashboard/payments" className="mt-4 block text-center text-sm font-semibold text-tea-600 hover:underline">
          Back to Payments
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link to="/dashboard/payments" className="text-sm font-semibold text-tea-600 hover:underline">
          &larr; Back to Payments
        </Link>
        <button onClick={handlePrint} className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700">
          Print Receipt
        </button>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm print:shadow-none print:border-0">
        <div className="border-b border-gray-200 pb-6">
          <h1 className="text-2xl font-bold text-tea-800">TeaLink</h1>
          <p className="text-xs text-gray-500">Tea Trading &amp; Payments Platform</p>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500">Receipt Number</p>
            <p className="font-mono text-sm font-bold text-gray-900">{receipt.receiptNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Date</p>
            <p className="text-sm font-semibold">{new Date(receipt.date).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-tea-50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-tea-700">
              {receipt.type === 'INCOMING' ? 'Received From' : 'Paid To'}
            </span>
            <span className="rounded-full bg-tea-600 px-3 py-1 text-xs font-bold text-white">PAID</span>
          </div>
          <p className="mt-2 text-lg font-bold text-gray-900">
            {receipt.type === 'INCOMING' ? receipt.from.name : receipt.to.name}
          </p>
          <p className="text-xs text-gray-500">{receipt.type === 'INCOMING' ? receipt.from.email : receipt.to.email}</p>
          {receipt.type === 'INCOMING' ? receipt.from.phone && <p className="text-xs text-gray-500">{receipt.from.phone}</p> : null}
          {receipt.type === 'OUTGOING' ? receipt.to.phone && <p className="text-xs text-gray-500">{receipt.to.phone}</p> : null}
        </div>

        {receipt.collection && (
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Tea Collection Details</p>
            <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-500">Weight</p>
                <p className="font-semibold">{receipt.collection.weightKg.toLocaleString()} kg</p>
              </div>
              <div>
                <p className="text-gray-500">Price per kg</p>
                <p className="font-semibold">KSh {receipt.collection.pricePerKg.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-500">Collection Date</p>
                <p className="font-semibold">{new Date(receipt.collection.date).toLocaleDateString()}</p>
              </div>
              {receipt.collection.farmer && (
                <div>
                  <p className="text-gray-500">Farmer</p>
                  <p className="font-semibold">{receipt.collection.farmer}</p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 border-t border-dashed border-gray-300 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-500">Amount</span>
            <span className="text-2xl font-bold text-tea-800">KSh {receipt.amount.toLocaleString()}</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 text-xs text-gray-500">
          <div>
            <p className="font-semibold text-gray-700">Payment Method</p>
            <p>{receipt.provider} &middot; {receipt.method}</p>
          </div>
          <div>
            <p className="font-semibold text-gray-700">Reference</p>
            <p className="font-mono">{receipt.reference}</p>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-400">
          This is an auto-generated receipt from TeaLink via Paystack.
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
        }
      `}</style>
    </div>
  );
}
