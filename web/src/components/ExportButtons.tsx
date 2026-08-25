import { useState } from 'react';
import { farmReportService } from '../services/tealink';

export function ExportButtons({ farmId, from, to }: { farmId: string; from?: string; to?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError('');
    try {
      await fn();
    } catch {
      setError('Export failed');
    } finally {
      setBusy(null);
    }
  }

  const buttons: Array<{ key: string; label: string; fn: () => Promise<void> }> = [
    { key: 'production', label: '🍵 Production', fn: () => farmReportService.production(farmId, from, to) },
    { key: 'attendance', label: '📋 Attendance', fn: () => farmReportService.attendance(farmId, from, to) },
    { key: 'workers', label: '👷 Workers', fn: () => farmReportService.workers(farmId, from, to) },
    { key: 'expenses', label: '🧾 Expenses', fn: () => farmReportService.expenses(farmId, from, to) },
    { key: 'full', label: '📄 Full Report', fn: () => farmReportService.full(farmId, from, to) },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Export</span>
      {buttons.map((b) => (
        <button
          key={b.key}
          onClick={() => run(b.key, b.fn)}
          disabled={busy !== null}
          className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-600 transition hover:border-tea-300 hover:bg-tea-50 hover:text-tea-700 disabled:opacity-50"
        >
          {busy === b.key ? '...' : b.label}
        </button>
      ))}
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
}
