import { useEffect, useState } from 'react';
import { api } from '../../api/client';

interface Expense {
  id: string;
  category: string;
  amount: string;
  description: string | null;
  incurredOn: string;
  createdAt: string;
}

interface ExpenseResponse {
  items: Expense[];
  totals: { amount: number; count: number };
  byCategory: Array<{ category: string; count: number; totalAmount: number }>;
  pagination: { page: number; total: number; pages: number };
}

export function BuyerExpensesPage() {
  const [data, setData] = useState<ExpenseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: '', amount: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    api<ExpenseResponse>('/expenses')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          category: form.category,
          amount: Number(form.amount),
          description: form.description || undefined,
        }),
      });
      setForm({ category: '', amount: '', description: '' });
      setShowForm(false);
      load();
    } catch { /* */ } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="mt-1 text-sm text-gray-500">Track your business expenses.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700"
        >
          {showForm ? 'Cancel' : '+ Add Expense'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Transport, Fuel, Labor"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (KSh)</label>
              <input
                required
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : 'Save Expense'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : data && data.items.length > 0 ? (
        <>
          {data.byCategory.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.byCategory.map((c) => (
                <div key={c.category} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <p className="text-sm font-semibold text-gray-700">{c.category}</p>
                  <p className="text-lg font-bold">KSh {c.totalAmount.toLocaleString()}</p>
                  <p className="text-xs text-gray-400">{c.count} entries</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700">Total Expenses</span>
              <span className="text-xl font-bold text-red-600">KSh {data.totals.amount.toLocaleString()}</span>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((e) => (
                  <tr key={e.id} className="bg-white">
                    <td className="whitespace-nowrap px-4 py-3">{new Date(e.incurredOn).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">{e.category}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{e.description || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-red-600">KSh {Number(e.amount).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No expenses recorded yet.</p>
        </div>
      )}
    </div>
  );
}
