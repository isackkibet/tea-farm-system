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

export function FarmerJobsPage() {
  const [jobs, setJobs] = useState<PluckingJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', farmName: '', location: '',
    workersNeeded: 1, expectedDate: '', estimatedKg: '', payPerKg: '',
  });

  const load = () => {
    setLoading(true);
    jobService.list()
      .then((res) => setJobs(res.items))
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await jobService.create({
        title: form.title,
        description: form.description || undefined,
        farmName: form.farmName,
        location: form.location,
        workersNeeded: Number(form.workersNeeded),
        expectedDate: form.expectedDate,
        estimatedKg: form.estimatedKg ? Number(form.estimatedKg) : undefined,
        payPerKg: Number(form.payPerKg),
      });
      setShowForm(false);
      setForm({ title: '', description: '', farmName: '', location: '', workersNeeded: 1, expectedDate: '', estimatedKg: '', payPerKg: '' });
      load();
    } catch { /* */ } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Plucking Jobs</h1>
          <p className="mt-1 text-sm text-gray-500">Post jobs and manage plucker applications.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-tea-600 px-4 py-2 text-sm font-semibold text-white hover:bg-tea-700"
        >
          {showForm ? 'Cancel' : '+ Post Job'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-6 rounded-xl border border-tea-200 bg-white p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Job Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} required />
            <Field label="Farm Name" value={form.farmName} onChange={(v) => setForm({ ...form, farmName: v })} required />
            <Field label="Location" value={form.location} onChange={(v) => setForm({ ...form, location: v })} required />
            <Field label="Workers Needed" type="number" value={form.workersNeeded} onChange={(v) => setForm({ ...form, workersNeeded: Number(v) })} required />
            <Field label="Expected Date" type="date" value={form.expectedDate} onChange={(v) => setForm({ ...form, expectedDate: v })} required />
            <Field label="Est. Kg" type="number" value={form.estimatedKg} onChange={(v) => setForm({ ...form, estimatedKg: v })} />
            <Field label="Pay per Kg (KSh)" type="number" value={form.payPerKg} onChange={(v) => setForm({ ...form, payPerKg: v })} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              rows={3}
            />
          </div>
          <button type="submit" disabled={submitting}
            className="rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60">
            {submitting ? 'Posting...' : 'Post Job'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="mt-8 text-center text-sm text-gray-400">Loading...</p>
      ) : jobs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No jobs posted yet.</p>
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
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                <span>{j.workersNeeded} workers needed</span>
                <span>KSh {Number(j.payPerKg).toLocaleString()}/kg</span>
                <span>By {new Date(j.expectedDate).toLocaleDateString()}</span>
                {j.applicationCount !== undefined && <span>{j.applicationCount} applications</span>}
              </div>
              <Link to={`/farmer/jobs/${j.id}`} className="mt-3 inline-block text-xs font-semibold text-tea-600 hover:underline">
                View Details &rarr;
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ label, type = 'text', value, onChange, required }: {
  label: string; type?: string; value: string | number; onChange: (v: string) => void; required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-gray-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-tea-500 focus:ring-1 focus:ring-tea-500"
      />
    </div>
  );
}
