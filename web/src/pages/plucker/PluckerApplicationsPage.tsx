import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { jobService } from '../../services/tealink';
import type { JobApplication } from '../../types';

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  ACCEPTED: 'bg-tea-100 text-tea-800',
  REJECTED: 'bg-red-100 text-red-600',
  COMPLETED: 'bg-blue-100 text-blue-700',
};

export function PluckerApplicationsPage() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    jobService.myApplications()
      .then((res) => setApplications(res.applications))
      .catch(() => setApplications([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">My Applications</h1>
      <p className="mt-1 text-sm text-gray-500">Track your job applications and their status.</p>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : applications.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">You haven't applied to any jobs yet.</p>
          <Link to="/plucker/jobs" className="mt-2 inline-block text-sm font-semibold text-tea-600 hover:underline">
            Browse Jobs &rarr;
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {applications.map((a) => (
            <div key={a.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">{a.job?.title ?? 'Job'}</h3>
                  <p className="text-sm text-gray-500">{a.job?.farmName} &middot; {a.job?.location}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[a.status]}`}>{a.status}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                <span>Applied {new Date(a.appliedAt).toLocaleDateString()}</span>
                {a.job?.payPerKg && <span>KSh {Number(a.job.payPerKg).toLocaleString()}/kg</span>}
                {a.job?.farmer?.name && <span>Farmer: {a.job.farmer.name}</span>}
              </div>
              {a.message && <p className="mt-2 text-sm text-gray-500 italic">"{a.message}"</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
