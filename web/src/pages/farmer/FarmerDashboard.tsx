import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/auth-context';
import { farmerService, teaService, collectionService } from '../../services/tealink';
import { api } from '../../api/client';
import type { TeaAvailability } from '../../types';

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

  useEffect(() => {
    Promise.all([
      teaService.myAvailability(),
      farmerService.getMyProfile(),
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
      {/* ── Header ── */}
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

      {/* ── Profile incomplete banner ── */}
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

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Tea Available"
          value={`${activeKg} KG`}
          sub="Visible to nearby buyers"
          icon={<span>🍃</span>}
        />
        <StatCard
          label="Active Posts"
          value={String(activePosts.length)}
          sub="Availability declarations"
          accent="blue"
          icon={<span>📋</span>}
        />
        <StatCard
          label="Collections"
          value={String(collections.count)}
          sub={`${collections.weightKg} KG total`}
          accent="amber"
          icon={<span>📦</span>}
        />
        <StatCard
          label="Total Earnings"
          value={`KSh ${collections.grossAmount.toLocaleString()}`}
          sub="Via M-PESA payments"
          accent="green"
          icon={<span>💰</span>}
        />
      </div>

      {/* ── Pending requests + Availability ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pending collection requests */}
        <Card>
          <CardHeader
            title="Collection Requests"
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
                    {Number(req.estimatedKg)} KG requested ·{' '}
                    {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="amber">Pending</Badge>
              </li>
            ))}
          </ul>
          {pendingRequests.length === 0 && !loading && (
            <EmptyState
              icon="📥"
              title="No pending requests"
              description="When buyers request your tea, they'll appear here."
            />
          )}
          <div className="mt-4 border-t border-gray-100 pt-4">
            <Link
              to="/farmer/requests"
              className="text-sm font-medium text-tea-600 hover:text-tea-700"
            >
              View all requests →
            </Link>
          </div>
        </Card>

        {/* Current availability */}
        <Card>
          <CardHeader
            title="My Tea Availability"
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
              <Link
                to="/farmer/availability"
                className="text-sm font-medium text-tea-600 hover:text-tea-700"
              >
                Manage availability →
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* ── Quick actions strip ── */}
      <Card>
        <CardHeader title="Quick Actions" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { to: '/farmer/farms', icon: '🌿', label: 'My Farms' },
            { to: '/farmer/collections', icon: '📦', label: `Collections (${collections.count})` },
            { to: '/farmer/payments', icon: '💰', label: 'Payments' },
            { to: '/farmer/pluckers', icon: '🔍', label: 'Find Pluckers' },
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
