import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../context/auth-context';
import { jobService, pluckerService } from '../../services/tealink';
import type { PluckingJob, JobApplication, PluckerProfile } from '../../types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const APP_STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Pending', color: 'text-amber-600' },
  ACCEPTED: { label: 'Accepted', color: 'text-green-600' },
  REJECTED: { label: 'Rejected', color: 'text-red-600' },
  COMPLETED: { label: 'Completed', color: 'text-blue-600' },
  CANCELLED: { label: 'Cancelled', color: 'text-gray-500' },
};

const JOB_STATUS: Record<string, { label: string; color: string }> = {
  OPEN: { label: 'Open', color: 'text-green-600' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-amber-600' },
  COMPLETED: { label: 'Completed', color: 'text-blue-600' },
  CANCELLED: { label: 'Cancelled', color: 'text-gray-500' },
};

export function PluckerDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<PluckerProfile | null>(null);
  const [openJobs, setOpenJobs] = useState(0);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [recentJobs, setRecentJobs] = useState<PluckingJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      pluckerService.getMyProfile().then((r) => setProfile(r.profile)),
      jobService.list().then((r) => {
        setOpenJobs(r.pagination.total);
        setRecentJobs(r.items.slice(0, 4));
      }),
      jobService.myApplications().then((r) => setApplications(r.applications)).catch(() => {}),
    ])
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const completedJobs = applications.filter((a) => a.status === 'COMPLETED').length;
  const pendingApps = applications.filter((a) => a.status === 'PENDING').length;
  const totalKgPlucked = applications
    .filter((a) => a.status === 'COMPLETED' && a.job?.estimatedKg)
    .reduce((sum, a) => sum + Number(a.job?.estimatedKg ?? 0), 0);
  const totalEarnings = applications
    .filter((a) => a.status === 'COMPLETED' && a.job?.estimatedKg && a.job?.payPerKg)
    .reduce((sum, a) => sum + Number(a.job?.estimatedKg ?? 0) * Number(a.job?.payPerKg ?? 0), 0);

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-gray-500">Find work near you and track your progress.</p>
        </div>
        <Button href="/plucker/find-jobs" size="md">
          Find Jobs
        </Button>
      </div>

      {!loading && profile && !profile.verified && (
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-800">Get verified to stand out</p>
            <p className="mt-0.5 text-xs text-blue-700">
              Complete your profile so farmers can trust and hire you faster.
            </p>
          </div>
          <Button href="/plucker/profile" variant="secondary" size="sm" className="shrink-0">
            Complete profile
          </Button>
        </div>
      )}

      <div className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">My Work</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard
            label="Jobs Done"
            value={String(completedJobs)}
            sub="Completed successfully"
          />
          <StatCard
            label="KG Plucked"
            value={`${totalKgPlucked.toLocaleString()} KG`}
            sub="Total tea plucked"
            accent="blue"
          />
          <StatCard
            label="Earnings"
            value={`KSh ${totalEarnings.toLocaleString()}`}
            sub="Total earned"
            accent="green"
          />
          <StatCard
            label="Rating"
            value={profile ? `${Number(profile.rating).toFixed(1)}` : '--'}
            sub={profile?.verified ? 'Verified' : 'Not verified'}
            accent="amber"
          />
          <StatCard
            label="Open Jobs"
            value={String(openJobs)}
            sub="Available nearby"
            accent="blue"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Jobs Near You"
            subtitle={openJobs > 0 ? `${openJobs} open positions` : undefined}
            action={
              <Link to="/plucker/find-jobs" className="text-xs font-medium text-tea-600 hover:text-tea-700">
                Browse all
              </Link>
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {recentJobs.map((j) => {
              const s = JOB_STATUS[j.status] ?? { label: j.status, color: 'text-gray-500' };
              return (
                <li key={j.id} className="py-3">
                  <Link to={`/plucker/jobs/${j.id}`} className="group flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold group-hover:text-tea-600">{j.title}</p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {j.farmName} -- KSh {Number(j.payPerKg).toLocaleString()}/kg
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {new Date(j.expectedDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {j.distanceKm != null && (
                        <span className="shrink-0 text-xs text-gray-400">{j.distanceKm} km</span>
                      )}
                      <span className={`text-xs font-medium ${s.color}`}>{s.label}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {recentJobs.length === 0 && !loading && (
            <EmptyState icon="" title="No open jobs" description="New plucking jobs will appear here as farmers post them." />
          )}
        </Card>

        <Card>
          <CardHeader
            title="My Applications"
            action={
              pendingApps > 0 ? <span className="text-xs font-medium text-amber-600">{pendingApps} pending</span> : undefined
            }
          />
          <ul className="mt-4 divide-y divide-gray-100">
            {applications.slice(0, 5).map((a) => {
              const s = APP_STATUS[a.status] ?? { label: a.status, color: 'text-gray-500' };
              return (
                <li key={a.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium">{a.job?.title ?? 'Plucking job'}</p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      {a.job?.farmName ?? ''}{a.appliedAt ? ` on ${new Date(a.appliedAt).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  <span className={`text-xs font-medium ${s.color}`}>{s.label}</span>
                </li>
              );
            })}
          </ul>
          {applications.length === 0 && !loading && (
            <EmptyState
              icon=""
              title="No applications yet"
              description="Apply to jobs and track them here."
              action={<Button href="/plucker/find-jobs" size="sm">Find jobs</Button>}
            />
          )}
          {applications.length > 0 && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <Link to="/plucker/applications" className="text-sm font-medium text-tea-600 hover:text-tea-700">
                View all applications
              </Link>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Quick Actions" />
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { to: '/plucker/schedule', label: 'My Schedule' },
            { to: '/plucker/earnings', label: 'Earnings' },
            { to: '/plucker/profile', label: 'My Profile' },
            { to: '/plucker/applications', label: `Applications (${applications.length})` },
          ].map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-gray-50 px-3 py-4 text-center text-xs font-medium text-gray-700 transition-colors hover:bg-tea-50 hover:text-tea-700"
            >
              {a.label}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
