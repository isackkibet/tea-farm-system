import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { WeatherWidget } from '../../components/WeatherWidget';
import { useAuth } from '../../context/auth-context';
import { farmerService, teaService, collectionService, pluckerService, farmService, factoryService, workerPaymentService, productionDashboardService } from '../../services/tealink';
import { api } from '../../api/client';
import type { TeaAvailability, Farm, Factory, WorkerPaymentSummary } from '../../types';

interface CollectionRequest {
  id: string;
  estimatedKg: string;
  status: string;
  buyer: { name: string };
  createdAt: string;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const STATUS_BADGE: Record<string, { label: string; variant: 'amber' | 'green' | 'red' | 'gray' }> = {
  AVAILABLE: { label: 'Available', variant: 'green' },
  RESERVED: { label: 'Reserved', variant: 'amber' },
  COLLECTED: { label: 'Collected', variant: 'gray' },
  EXPIRED: { label: 'Expired', variant: 'red' },
};

export function FarmerDashboard() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<TeaAvailability[]>([]);
  const [profileComplete, setProfileComplete] = useState(true);
  const [collections, setCollections] = useState({ weightKg: 0, grossAmount: 0, count: 0 });
  const [pendingRequests, setPendingRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState(0);
  const [rating] = useState<number | null>(null);
  const [availablePluckers, setAvailablePluckers] = useState(0);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [factories, setFactories] = useState<Factory[]>([]);
  const [workerSummaries, setWorkerSummaries] = useState<WorkerPaymentSummary[]>([]);
  const [todayStats, setTodayStats] = useState<{ kg: number; pay: number; bonus: number }>({ kg: 0, pay: 0, bonus: 0 });

  useEffect(() => {
    Promise.all([
      teaService.myAvailability(),
      farmerService.getMyProfile(),
      farmService.list().then((r) => { if (r.farms.length > 0) setFarm(r.farms[0]); }).catch(() => {}),
      collectionService
        .list()
        .then((r) =>
          setCollections({
            weightKg: r.totals.weightKg,
            grossAmount: r.totals.grossAmount,
            count: r.items.length,
          }),
        ),
      api<{ items: CollectionRequest[] }>('/requests?status=PENDING')
        .then((r) => setPendingRequests(r.items))
        .catch(() => {}),
      api<{ pagination: { total: number } }>('/jobs?status=OPEN')
        .then((r) => setJobs(r.pagination.total))
        .catch(() => {}),
      pluckerService.list({ available: true })
        .then((r) => setAvailablePluckers(r.items.length))
        .catch(() => {}),
      farmService.list().then((r) => {
        if (r.farms.length > 0) {
          setFarm(r.farms[0]);
          factoryService.list(r.farms[0].id).then((fr) => setFactories(fr.factories)).catch(() => {});
          workerPaymentService.summary(r.farms[0].id).then((wr) => setWorkerSummaries(wr.workers)).catch(() => {});
          productionDashboardService.get(r.farms[0].id).then((dr) => {
            setTodayStats({ kg: dr.today?.totalKg ?? 0, pay: dr.today?.totalPay ?? 0, bonus: dr.today?.totalBonus ?? 0 });
          }).catch(() => {});
        }
      }).catch(() => {}),
    ])
      .then(([availabilityRes, profileRes]) => {
        setPosts(availabilityRes.availability);
        const p = profileRes.profile;
        setProfileComplete(Boolean(p?.farmName && p?.location && p?.mpesaPhone));
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const activeKg = posts
    .filter((p) => p.status === 'AVAILABLE' || p.status === 'RESERVED')
    .reduce((sum, p) => sum + Number(p.estimatedKg), 0);

  const activePosts = posts.filter((p) => p.status !== 'EXPIRED');

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting()}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500">Here's what's happening on your farm today.</p>
        </div>
        <Button href="/farmer/availability" size="md">
          🍃 Declare Availability
        </Button>
      </div>

      {/* Weather widget */}
      {farm?.latitude && farm?.longitude && (
        <WeatherWidget lat={farm.latitude} lon={farm.longitude} compact />
      )}

      {/* Profile incomplete banner */}
      {!loading && !profileComplete && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-800">Complete your farm profile</p>
            <p className="mt-0.5 text-xs text-amber-700">
              Add your farm location and M-PESA number so buyers can find and pay you.
            </p>
          </div>
          <Button href="/farmer/profile" variant="secondary" size="sm" className="shrink-0">
            Set up profile →
          </Button>
        </div>
      )}

      {/* ── MY FARM Stats ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">My Farm</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard
            label="Tea Sold"
            value={`${collections.weightKg.toLocaleString()} KG`}
            sub="Total tea sold"
            icon={<span>🌱</span>}
          />
          <StatCard
            label="Earnings"
            value={`KSh ${collections.grossAmount.toLocaleString()}`}
            sub="Total earned"
            accent="green"
            icon={<span>💰</span>}
          />
          <StatCard
            label="Collections"
            value={String(collections.count)}
            sub="Total deliveries"
            accent="blue"
            icon={<span>📦</span>}
          />
          <StatCard
            label="Rating"
            value={rating != null ? `${rating.toFixed(1)} ⭐` : '—'}
            sub="Buyer ratings"
            accent="amber"
            icon={<span>⭐</span>}
          />
          <StatCard
            label="Tea Available"
            value={`${activeKg} KG`}
            sub="Visible to buyers"
            accent="green"
            icon={<span>🍃</span>}
          />
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pending collection requests */}
        <Card>
          <CardHeader
            title="📥 Collection Requests"
            subtitle={pendingRequests.length > 0 ? `${pendingRequests.length} pending` : 'No new requests'}
            action={
              pendingRequests.length > 0 ? (
                <Badge variant="amber">{pendingRequests.length}</Badge>
              ) : undefined
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {pendingRequests.slice(0, 4).map((req) => (
              <li key={req.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{req.buyer?.name ?? 'Unknown buyer'}</p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    {Number(req.estimatedKg)} KG · {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="amber">Pending</Badge>
              </li>
            ))}
          </ul>
          {pendingRequests.length === 0 && !loading && (
            <EmptyState icon="📥" title="No pending requests" description="When buyers request your tea, they'll appear here." />
          )}
          <div className="mt-4 border-t border-gray-100 pt-4">
            <Link to="/farmer/requests" className="text-sm font-medium text-tea-600 hover:text-tea-700">
              View all requests →
            </Link>
          </div>
        </Card>

        {/* Tea availability */}
        <Card>
          <CardHeader
            title="🍃 Tea Availability"
            action={
              <Link to="/farmer/availability" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                + Declare
              </Link>
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {activePosts.slice(0, 4).map((p) => {
              const s = STATUS_BADGE[p.status] ?? { label: p.status, variant: 'gray' as const };
              return (
                <li key={p.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold">{Number(p.estimatedKg)} KG</p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      Available {new Date(p.availableDate).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={s.variant}>{s.label}</Badge>
                </li>
              );
            })}
          </ul>
          {activePosts.length === 0 && !loading && (
            <EmptyState
              icon="🌿"
              title="No availability posted"
              description="Let nearby buyers know you have tea ready."
              action={<Button href="/farmer/availability" size="sm">Post availability</Button>}
            />
          )}
          {activePosts.length > 0 && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <Link to="/farmer/availability" className="text-sm font-medium text-tea-600 hover:text-tea-700">
                Manage availability →
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* ── Plucking Jobs + Pluckers ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="👷 Plucking Jobs"
            subtitle={jobs > 0 ? `${jobs} open` : undefined}
            action={
              <Link to="/farmer/jobs" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                Manage →
              </Link>
            }
          />
          <div className="mt-4 text-center py-4">
            <p className="text-3xl font-bold text-tea-600">{jobs}</p>
            <p className="mt-1 text-sm text-gray-500">Open jobs posted</p>
          </div>
          <div className="mt-3 border-t border-gray-100 pt-3">
            <Link to="/farmer/jobs" className="text-sm font-medium text-tea-600 hover:text-tea-700">
              Post or manage jobs →
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="🔍 Available Pluckers"
            subtitle={availablePluckers > 0 ? `${availablePluckers} available` : undefined}
            action={
              <Link to="/farmer/pluckers" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                Browse →
              </Link>
            }
          />
          <div className="mt-4 text-center py-4">
            <p className="text-3xl font-bold text-blue-600">{availablePluckers}</p>
            <p className="mt-1 text-sm text-gray-500">Pluckers near you</p>
          </div>
          <div className="mt-3 border-t border-gray-100 pt-3">
            <Link to="/farmer/pluckers" className="text-sm font-medium text-tea-600 hover:text-tea-700">
              Find pluckers for your farm →
            </Link>
          </div>
        </Card>
      </div>

      {/* ── Today's Production & Worker Payments ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="🏭 Today's Production"
            subtitle={todayStats.kg > 0 ? `${todayStats.kg} KG today` : undefined}
            action={<Link to="/farmer/production" className="text-xs font-medium text-tea-600 hover:text-tea-700">Record →</Link>}
          />
          <div className="mt-4 grid grid-cols-3 gap-3 px-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-tea-700">{todayStats.kg}</p>
              <p className="text-xs text-gray-500">KG Plucked</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-700">Sh {todayStats.pay.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Total Pay</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-700">Sh {todayStats.bonus.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Bonus</p>
            </div>
          </div>
          <div className="mt-4 border-t border-gray-100 pt-3">
            <Link to="/farmer/production" className="text-sm font-medium text-tea-600 hover:text-tea-700">
              View all production records →
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="👷 Worker Balances"
            subtitle={workerSummaries.length > 0 ? `${workerSummaries.length} workers` : undefined}
            action={<Link to="/farmer/worker-payments" className="text-xs font-medium text-tea-600 hover:text-tea-700">Pay →</Link>}
          />
          {workerSummaries.length === 0 ? (
            <EmptyState icon="👷" title="No workers" description="Add workers to track payments" />
          ) : (
            <ul className="divide-y">
              {workerSummaries.slice(0, 4).map((w) => (
                <li key={w.id} className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <p className="text-sm font-medium">{w.name}</p>
                    <p className="text-[10px] text-gray-400">{w.totalPlucked.toLocaleString()} KG plucked</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${w.balance > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                      Sh {w.balance.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-gray-400">owed</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {workerSummaries.length > 0 && (
            <div className="mt-3 border-t border-gray-100 pt-3">
              <Link to="/farmer/worker-payments" className="text-sm font-medium text-tea-600 hover:text-tea-700">
                View all workers →
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader title="Quick Actions" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { to: '/farmer/production', icon: '📊', label: 'Production' },
            { to: '/farmer/factories', icon: '🏭', label: `Factories (${factories.length})` },
            { to: '/farmer/worker-payments', icon: '💰', label: 'Worker Payments' },
            { to: '/farmer/farms', icon: '🌿', label: 'My Farms' },
            { to: '/farmer/collections', icon: '📦', label: `Collections (${collections.count})` },
            { to: '/farmer/payments', icon: '💸', label: 'My Payments' },
            { to: '/farmer/pluckers', icon: '🔍', label: 'Find Pluckers' },
            { to: '/farmer/jobs', icon: '🔧', label: 'Plucking Jobs' },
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
  );
}
