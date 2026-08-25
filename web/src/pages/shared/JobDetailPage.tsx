import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router';
import { useAuth } from '../../context/auth-context';
import { jobService } from '../../services/tealink';
import type { PluckingJob } from '../../types';

const STATUS_STYLE: Record<string, string> = {
  OPEN: 'bg-green-100 text-green-700',
  IN_PROGRESS: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-gray-200 text-gray-600',
  CANCELLED: 'bg-red-100 text-red-600',
};

export function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState<PluckingJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const load = () => {
    if (!id) return;
    jobService.get(id).then((res) => {
      setJob(res.job);
      setLoading(false);
    });
  };

  useEffect(load, [id]);

  const handleApply = async () => {
    if (!id) return;
    setApplying(true);
    try {
      await jobService.apply(id, message || undefined);
      setMessage('');
      load();
    } catch { /* */ } finally {
      setApplying(false);
    }
  };

  const handleDecide = async (appId: string, status: 'ACCEPTED' | 'REJECTED') => {
    if (!id) return;
    setActionLoading(true);
    try {
      await jobService.decideApplication(id, appId, status);
      load();
    } catch { /* */ } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await jobService.complete(id);
      load();
    } catch { /* */ } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <p className="text-sm text-gray-400">Loading...</p>;
  if (!job) return <p className="text-sm text-red-500">Job not found.</p>;

  const isFarmer = user?.role === 'FARMER' || user?.role === 'ADMIN';
  const isPlucker = user?.role === 'PLUCKER';
  const alreadyApplied = job.applications?.some((a) => a.pluckerId === user?.id);

  return (
    <div className="max-w-3xl">
      <Link to={isPlucker ? '/plucker/jobs' : '/farmer/jobs'} className="text-sm font-semibold text-tea-600 hover:underline">
        &larr; Back to Jobs
      </Link>

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{job.title}</h1>
            <p className="text-sm text-gray-500">{job.farmName} &middot; {job.location}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[job.status]}`}>{job.status}</span>
        </div>

        {job.description && <p className="mt-4 text-sm text-gray-600">{job.description}</p>}

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
          <div>
            <p className="text-gray-500">Workers</p>
            <p className="font-semibold">{job.workersNeeded}</p>
          </div>
          <div>
            <p className="text-gray-500">Pay/kg</p>
            <p className="font-semibold text-tea-700">KSh {Number(job.payPerKg).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-500">Date</p>
            <p className="font-semibold">{new Date(job.expectedDate).toLocaleDateString()}</p>
          </div>
          {job.estimatedKg && (
            <div>
              <p className="text-gray-500">Est. Yield</p>
              <p className="font-semibold">{Number(job.estimatedKg).toLocaleString()} kg</p>
            </div>
          )}
        </div>

        <p className="mt-3 text-xs text-gray-400">Posted by {job.farmer?.name}</p>

        {isPlucker && job.status === 'OPEN' && !alreadyApplied && (
          <div className="mt-6 border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900">Apply for this job</h3>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Optional: tell the farmer why you're a good fit..."
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              rows={3}
            />
            <button onClick={handleApply} disabled={applying}
              className="mt-2 rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60">
              {applying ? 'Applying...' : 'Apply Now'}
            </button>
          </div>
        )}

        {isPlucker && alreadyApplied && (
          <div className="mt-6 rounded-lg bg-tea-50 p-3 text-sm text-tea-700">
            You have already applied to this job.
          </div>
        )}

        {isFarmer && job.applications && job.applications.length > 0 && (
          <div className="mt-6 border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900">Applications ({job.applications.length})</h3>
            <div className="mt-3 space-y-3">
              {job.applications.map((a) => (
                <div key={a.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{a.plucker?.name}</p>
                      <p className="text-xs text-gray-500">
                        {a.plucker?.pluckerProfile?.experienceYears} yrs exp &middot;
                        {a.plucker?.pluckerProfile?.dailyCapacityKg} kg/day &middot;
                        Rating: {a.plucker?.pluckerProfile?.rating?.toFixed(1) ?? 'N/A'}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      a.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                      a.status === 'ACCEPTED' ? 'bg-tea-100 text-tea-800' :
                      a.status === 'REJECTED' ? 'bg-red-100 text-red-600' :
                      'bg-blue-100 text-blue-700'
                    }`}>{a.status}</span>
                  </div>
                  {a.message && <p className="mt-2 text-sm text-gray-500 italic">"{a.message}"</p>}
                  {a.status === 'PENDING' && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => handleDecide(a.id, 'ACCEPTED')} disabled={actionLoading}
                        className="rounded-lg bg-tea-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-tea-700 disabled:opacity-60">
                        Accept
                      </button>
                      <button onClick={() => handleDecide(a.id, 'REJECTED')} disabled={actionLoading}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {isFarmer && job.status === 'IN_PROGRESS' && (
          <div className="mt-6 border-t border-gray-100 pt-4">
            <button onClick={handleComplete} disabled={actionLoading}
              className="rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60">
              {actionLoading ? 'Completing...' : 'Mark as Completed'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
