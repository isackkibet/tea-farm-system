import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { jobService } from '../../services/tealink';
import type { PluckingJob } from '../../types';

const STATUS_STYLE: Record<string, string> = {
  OPEN: 'bg-green-100 text-green-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-gray-200 text-gray-600',
  CANCELLED: 'bg-red-100 text-red-600',
};

export function PluckerJobsPage() {
  const [jobs, setJobs] = useState<PluckingJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    jobService.list({ search: search || undefined })
      .then((res) => setJobs(res.items))
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search]);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold">Available Jobs</h1>
      <p className="mt-1 text-sm text-gray-500">Browse open plucking jobs and apply.</p>

      <div className="mt-4">
        <input type="text" placeholder="Search jobs by title, farm, or location..." value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500" />
      </div>

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : jobs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No open jobs found.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {jobs.map((j) => (
            <div key={j.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900">{j.title}</h3>
                  <p className="text-sm text-gray-500">{j.farmName} &middot; {j.location}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[j.status]}`}>{j.status}</span>
              </div>
              {j.description && <p className="mt-2 text-sm text-gray-600 line-clamp-2">{j.description}</p>}
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                <span>{j.workersNeeded} workers</span>
                <span className="font-semibold text-tea-700">KSh {Number(j.payPerKg).toLocaleString()}/kg</span>
                <span>{new Date(j.expectedDate).toLocaleDateString()}</span>
                {j.distanceKm !== null && j.distanceKm !== undefined && <span>{j.distanceKm} km away</span>}
              </div>
              <p className="mt-2 text-xs text-gray-400">Posted by {j.farmer?.name}</p>
              <Link to={`/plucker/jobs/${j.id}`} className="mt-3 inline-block text-xs font-semibold text-tea-600 hover:underline">
                View & Apply &rarr;
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
