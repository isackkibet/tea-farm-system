import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { collectionService, reportService, teaService } from '../../services/tealink';
import type { ReportSummary, TeaAvailability } from '../../types';

export function BuyerDashboard() {
  const [items, setItems] = useState<TeaAvailability[]>([]);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      teaService.availableTea().then((r) => setItems(r.items.slice(0, 5))),
      reportService.range(today, today).then((s) => setSummary(s)),
      collectionService.list().then((r) =>
        setPending(r.items.filter((c) => c.paymentStatus === 'PENDING' && c.collectionStatus !== 'CANCELLED').length),
      ),
    ]).catch(() => undefined);
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Good day 👋</h1>
      <p className="mt-1 text-sm text-gray-500">Here is your buying overview.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tea Today" value={summary ? `${summary.kg} KG` : '—'} sub="Purchased today" />
        <StatCard label="Spent Today" value={summary ? `KSh ${summary.amountKes.toLocaleString()}` : '—'} sub="Money spent today" accent="blue" />
        <StatCard label="Farmers" value={summary ? String(summary.farmers) : '—'} sub="Bought from today" accent="amber" />
        <StatCard label="Pending Payments" value={String(pending)} sub="Awaiting payout" accent="red" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            🌱 Tea Available Now
          </h2>
          <ul className="mt-4 divide-y divide-gray-100">
            {items.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium">
                  {t.farmerName}
                  {t.verified && <span className="ml-1.5 text-tea-600">✓</span>}
                </span>
                <span className="flex items-center gap-6 text-gray-500">
                  <span>{Number(t.estimatedKg)} KG</span>
                  {t.distanceKm != null && <span>📍 {t.distanceKm} km</span>}
                </span>
              </li>
            ))}
            {items.length === 0 && (
              <li className="py-3 text-sm text-gray-400">No tea declared yet.</li>
            )}
          </ul>
          <Link
            to="/buyer/find-tea"
            className="mt-3 inline-block text-sm font-medium text-tea-600 hover:text-tea-700"
          >
            Find tea nearby →
          </Link>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            🚚 Recent Collections
          </h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-amber-50 py-4">
              <p className="text-xl font-bold">{summary?.collections ?? 0}</p>
              <p className="text-xs text-amber-700">Today</p>
            </div>
            <div className="rounded-lg bg-blue-50 py-4">
              <p className="text-xl font-bold">{pending}</p>
              <p className="text-xs text-blue-700">Pending</p>
            </div>
            <div className="rounded-lg bg-tea-50 py-4">
              <p className="text-xl font-bold">{summary?.kg ?? 0}</p>
              <p className="text-xs text-tea-700">KG today</p>
            </div>
          </div>
          <Link
            to="/buyer/collections"
            className="mt-3 inline-block text-sm font-medium text-tea-600 hover:text-tea-700"
          >
            View all collections →
          </Link>
        </section>
      </div>
    </div>
  );
}
