import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { NearbyMap, type MapMarker } from '../../components/NearbyMap';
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
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<TeaAvailability | null>(null);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    navigator.geolocation?.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
    );
    Promise.all([
      teaService.availableTea().then((r) => {
        setItems(r.items.slice(0, 10));
        if (r.items.length > 0) setSelected(r.items[0]);
      }),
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

  const avgDistance =
    items.length > 0
      ? (
          items.reduce((sum, i) => sum + (i.distanceKm ?? 0), 0) / items.filter((i) => i.distanceKm != null).length
        ).toFixed(1)
      : null;

  const mapMarkers: MapMarker[] = items.map((item) => ({
    id: item.id,
    name: item.farmerName ?? 'Farmer',
    subtitle: `${Number(item.estimatedKg)} KG`,
    distance: item.distanceKm,
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
    icon: '🌱',
    color: item.id === selected?.id ? '#16a34a' : '#22c55e',
    verified: item.verified,
    selected: item.id === selected?.id,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting()}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500">Here's your buying overview for today.</p>
        </div>
        <Button href="/buyer/nearby-map" size="md">
          🗺️ Tea Near Me
        </Button>
      </div>

      {/* ── TODAY Stats ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">Today</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard
            label="Tea Collected"
            value={summary ? `${summary.kg.toLocaleString()} KG` : '—'}
            sub="Purchased today"
            icon={<span>🌱</span>}
          />
          <StatCard
            label="Farmers"
            value={summary ? String(summary.farmers) : '—'}
            sub="Bought from today"
            accent="amber"
            icon={<span>👨‍🌾</span>}
          />
          <StatCard
            label="Spent"
            value={summary ? `KSh ${summary.amountKes.toLocaleString()}` : '—'}
            sub="Money spent today"
            accent="blue"
            icon={<span>💰</span>}
          />
          <StatCard
            label="Collections"
            value={summary ? String(summary.collections) : '—'}
            sub="Deliveries today"
            accent="green"
            icon={<span>🚚</span>}
          />
          <StatCard
            label="Avg Distance"
            value={avgDistance ? `${avgDistance} KM` : '—'}
            sub="Average farmer distance"
            accent="blue"
            icon={<span>📍</span>}
          />
        </div>
      </div>

      {/* ── Map + Tea Available ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Map */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader title="🗺️ Nearby Tea" subtitle="Map view of available farmers" action={
              <Link to="/buyer/nearby-map" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                Full map →
              </Link>
            } />
            <div className="mt-4">
              <NearbyMap
                markers={mapMarkers}
                center={coords ?? undefined}
                loading={loading}
                onSelect={(m) => {
                  const item = items.find((i) => i.id === m.id);
                  if (item) setSelected(item);
                }}
              />
            </div>
          </Card>
        </div>

        {/* Tea list sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="🌱 Available Now"
              subtitle={items.length > 0 ? `${items.length} farmers` : undefined}
              action={
                <Link to="/buyer/find-tea" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                  See all →
                </Link>
              }
            />
            <ul className="mt-3 divide-y divide-gray-100">
              {items.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <button
                    onClick={() => setSelected(t)}
                    className={`flex w-full items-center justify-between py-2.5 text-left transition-colors ${
                      selected?.id === t.id ? 'bg-tea-50 px-3 -mx-3' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold">{t.farmerName ?? 'Farmer'}</p>
                        {t.verified && <span className="text-[10px] text-green-600">✓</span>}
                      </div>
                      {t.farmName && <p className="text-xs text-gray-400">{t.farmName}</p>}
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold">{Number(t.estimatedKg)} KG</span>
                      {t.distanceKm != null && (
                        <p className="text-[10px] text-gray-400">📍 {t.distanceKm} km</p>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {items.length === 0 && !loading && (
              <EmptyState icon="🌿" title="No tea available" description="Check back soon." />
            )}
          </Card>

          {/* Quick actions */}
          <Card>
            <CardHeader title="Quick Actions" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { to: '/buyer/nearby-map', icon: '🗺️', label: 'Nearby Map' },
                { to: '/buyer/requests', icon: '📥', label: 'Requests' },
                { to: '/buyer/stk', icon: '📲', label: 'STK Push' },
                { to: '/buyer/reports', icon: '📊', label: 'Reports' },
                { to: '/buyer/expenses', icon: '🧾', label: 'Expenses' },
                { to: '/buyer/payments', icon: '💰', label: 'Payments' },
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

      {/* Pending payments bar */}
      {pending > 0 && (
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-xl">⏳</span>
              <div>
                <p className="text-sm font-bold text-gray-900">{pending} pending payment{pending === 1 ? '' : 's'}</p>
                <p className="text-xs text-gray-500">Farmers are waiting for payment</p>
              </div>
            </div>
            <Button href="/buyer/payments" variant="secondary" size="sm">
              View payments →
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
