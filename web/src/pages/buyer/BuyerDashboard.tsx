import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../context/auth-context';
import { collectionService, reportService, teaService } from '../../services/tealink';
import type { ReportSummary, TeaAvailability } from '../../types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function BuyerDashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState<TeaAvailability[]>([]);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      teaService.availableTea().then((r) => setItems(r.items.slice(0, 6))),
      reportService.range(today, today).then((s) => setSummary(s)),
      collectionService.list().then((r) =>
        setPending(
          r.items.filter(
            (c) => c.paymentStatus === 'PENDING' && c.collectionStatus !== 'CANCELLED',
          ).length,
        ),
      ),
    ])
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting()}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500">Here's your buying overview for today.</p>
        </div>
        <Button href="/buyer/find-tea" size="md">
          🌱 Find Tea Nearby
        </Button>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Tea Today"
          value={summary ? `${summary.kg} KG` : '—'}
          sub="Purchased today"
          icon={<span>🌱</span>}
        />
        <StatCard
          label="Spent Today"
          value={summary ? `KSh ${summary.amountKes.toLocaleString()}` : '—'}
          sub="Money spent today"
          accent="blue"
          icon={<span>💸</span>}
        />
        <StatCard
          label="Farmers Today"
          value={summary ? String(summary.farmers) : '—'}
          sub="Bought from today"
          accent="amber"
          icon={<span>👨‍🌾</span>}
        />
        <StatCard
          label="Pending Payments"
          value={String(pending)}
          sub="Awaiting payout"
          accent="red"
          icon={<span>⏳</span>}
        />
      </div>

      {/* ── Tea nearby + Collections summary ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tea available nearby */}
        <Card>
          <CardHeader
            title="🌱 Tea Available Now"
            subtitle={items.length > 0 ? `${items.length} farmers with stock` : undefined}
            action={
              <Link to="/buyer/find-tea" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                See all →
              </Link>
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {items.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold">{t.farmerName ?? 'Farmer'}</p>
                    {t.verified && (
                      <Badge variant="green">✓ Verified</Badge>
                    )}
                  </div>
                  {t.farmName && (
                    <p className="mt-0.5 text-xs text-gray-400">{t.farmName}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-sm font-bold">{Number(t.estimatedKg)} KG</span>
                  {t.distanceKm != null && (
                    <span className="text-xs text-gray-400">📍 {t.distanceKm} km</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {items.length === 0 && !loading && (
            <EmptyState
              icon="🌿"
              title="No tea available yet"
              description="Farmers near you haven't posted availability. Check back soon."
              action={<Button href="/buyer/find-tea" size="sm" variant="secondary">Browse farmers</Button>}
            />
          )}
        </Card>

        {/* Today's summary + quick actions */}
        <div className="flex flex-col gap-4">
          {/* Summary tiles */}
          <Card>
            <CardHeader title="🚚 Today's Collections" />
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center rounded-xl bg-tea-50 py-4">
                <span className="text-xl font-bold text-tea-700">{summary?.collections ?? 0}</span>
                <span className="mt-1 text-xs text-tea-600">Collected</span>
              </div>
              <div className="flex flex-col items-center rounded-xl bg-amber-50 py-4">
                <span className="text-xl font-bold text-amber-700">{pending}</span>
                <span className="mt-1 text-xs text-amber-600">Pending pay</span>
              </div>
              <div className="flex flex-col items-center rounded-xl bg-blue-50 py-4">
                <span className="text-xl font-bold text-blue-700">{summary?.kg ?? 0}</span>
                <span className="mt-1 text-xs text-blue-600">KG today</span>
              </div>
            </div>
            <div className="mt-4 border-t border-gray-100 pt-4">
              <Link to="/buyer/collections" className="text-sm font-medium text-tea-600 hover:text-tea-700">
                View all collections →
              </Link>
            </div>
          </Card>

          {/* Quick actions */}
          <Card>
            <CardHeader title="Quick Actions" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { to: '/buyer/requests', icon: '📥', label: 'Requests' },
                { to: '/buyer/stk', icon: '📲', label: 'STK Push' },
                { to: '/buyer/reports', icon: '📊', label: 'Reports' },
                { to: '/buyer/expenses', icon: '🧾', label: 'Expenses' },
              ].map((a) => (
                <Link
                  key={a.to}
                  to={a.to}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-gray-50 px-3 py-4 text-center text-xs font-medium text-gray-700 transition-colors hover:border-tea-200 hover:bg-tea-50 hover:text-tea-700"
                >
                  <span className="text-xl">{a.icon}</span>
                  {a.label}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
