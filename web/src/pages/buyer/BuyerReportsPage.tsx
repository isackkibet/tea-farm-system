import { useEffect, useState } from 'react';
import { reportService } from '../../services/tealink';
import type { ReportSummary } from '../../types';

function startOfDay(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function endOfDay(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(23, 59, 59, 999);
  return d.toISOString().slice(0, 10);
}

const RANGES = [
  { label: 'Today', from: startOfDay(0), to: endOfDay(0), accent: 'bg-tea-50 border-tea-200' },
  { label: 'This Week', from: startOfDay(6), to: endOfDay(0), accent: 'bg-blue-50 border-blue-200' },
  { label: 'This Month', from: startOfDay(29), to: endOfDay(0), accent: 'bg-amber-50 border-amber-200' },
];

export function BuyerReportsPage() {
  const [summaries, setSummaries] = useState<(ReportSummary & { label: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all(
      RANGES.map((r) =>
        reportService.range(r.from, r.to).then((s) => ({ ...s, label: r.label })),
      ),
    )
      .then(setSummaries)
      .catch(() => setSummaries([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Reports</h1>
      <p className="mt-1 text-sm text-gray-500">Your tea purchasing at a glance.</p>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {summaries.map((s, i) => (
            <div
              key={s.label}
              className={`rounded-xl border p-5 shadow-sm ${RANGES[i].accent}`}
            >
              <p className="text-sm font-semibold uppercase tracking-wide text-gray-600">{s.label}</p>
              <div className="mt-4 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-gray-500">Tea purchased</span>
                  <span className="text-lg font-bold">{s.kg.toLocaleString()} KG</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-gray-500">Money spent</span>
                  <span className="text-lg font-bold">KSh {s.amountKes.toLocaleString()}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-gray-500">Farmers</span>
                  <span className="text-lg font-bold">{s.farmers}</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-gray-200 pt-2">
                  <span className="text-sm text-gray-500">Pending payments</span>
                  <span className="text-lg font-bold text-amber-600">
                    KSh {s.pendingKes.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
