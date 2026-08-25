import { useState } from 'react';
import { paymentService } from '../../services/tealink';

export function BuyerStkPushPage() {
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ message: string; displayText: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSubmitting(true);
    try {
      const res = await paymentService.initiateStk({
        amount: Number(amount),
        phone,
        purpose: purpose || undefined,
      });
      setResult({ message: res.message, displayText: res.displayText });
      setAmount('');
      setPhone('');
      setPurpose('');
    } catch (err: any) {
      setError(err.message || 'Failed to initiate STK push');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">M-PESA STK Push</h1>
      <p className="mt-1 text-sm text-gray-500">
        Collect payment from a customer via <span className="font-semibold text-tea-700">Paystack M-PESA</span>.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {result && (
          <div className="rounded-lg bg-tea-50 px-4 py-3 text-sm text-tea-700">
            <p className="font-semibold">{result.message}</p>
            {result.displayText && <p className="mt-1 text-tea-600">{result.displayText}</p>}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">Amount (KSh)</label>
          <input
            required
            type="number"
            min="1"
            max="1000000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="2000"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-lg font-semibold focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
          />
        </div>

<div>
           <label className="block text-sm font-medium text-gray-700">M-PESA Phone Number</label>
           <input
             required
             type="tel"
             value={phone}
             onChange={(e) => setPhone(e.target.value)}
             placeholder="0712345678 or 254712345678"
             className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
           />
           <p className="mt-1 text-xs text-gray-400">
             Use <code className="bg-gray-100 px-1 rounded">254712345678</code> for Paystack test mode.
             Real numbers only work with live Paystack keys.
           </p>
         </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Purpose (optional)</label>
          <input
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="e.g. Tea collection payment"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-tea-600 py-3 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60"
        >
          {submitting ? 'Sending STK Push...' : '📱 Request Payment (STK Push)'}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-5">
        <h2 className="text-sm font-semibold text-gray-700">How it works</h2>
        <ol className="mt-2 space-y-1 text-sm text-gray-600">
          <li>1. Enter the amount and customer's M-PESA number</li>
          <li>2. Customer receives an M-PESA prompt on their phone</li>
          <li>3. Customer enters their M-PESA PIN to approve</li>
          <li>4. Payment is confirmed via Paystack webhook</li>
        </ol>
      </div>
    </div>
  );
}
