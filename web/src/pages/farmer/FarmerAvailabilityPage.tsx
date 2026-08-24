import { useEffect, useState } from 'react';
import { ApiRequestError } from '../../api/client';
import { teaService } from '../../services/tealink';
import type { TeaAvailability } from '../../types';

const STATUS_STYLE: Record<TeaAvailability['status'], string> = {
  AVAILABLE: 'bg-tea-100 text-tea-800',
  RESERVED: 'bg-blue-100 text-blue-700',
  COLLECTED: 'bg-gray-200 text-gray-600',
  EXPIRED: 'bg-amber-100 text-amber-700',
};

export function FarmerAvailabilityPage() {
  const [posts, setPosts] = useState<TeaAvailability[]>([]);
  const [estimatedKg, setEstimatedKg] = useState('');
  const [availableDate, setAvailableDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = () =>
    teaService
      .myAvailability()
      .then((res) => setPosts(res.availability))
      .catch(() => setError('Could not load your availability posts'));

  useEffect(() => {
    load();
  }, []);

  const handleDeclare = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await teaService.declareAvailability({
        estimatedKg: Number(estimatedKg),
        availableDate,
      });
      setEstimatedKg('');
      load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not declare availability');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCollected = async (id: string) => {
    await teaService.markCollected(id).catch(() => setError('Could not update post'));
    load();
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold">Tea Availability</h1>
      <p className="mt-1 text-sm text-gray-500">
        Declare the tea you have ready so nearby buyers can find you.
      </p>

      <form
        onSubmit={handleDeclare}
        className="mt-6 flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label htmlFor="kg" className="block text-sm font-medium text-gray-700">
            Estimated kg ready
          </label>
          <input
            id="kg"
            required
            type="number"
            min="0.5"
            step="0.5"
            value={estimatedKg}
            onChange={(e) => setEstimatedKg(e.target.value)}
            placeholder="e.g. 120"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="date" className="block text-sm font-medium text-gray-700">
            Available date
          </label>
          <input
            id="date"
            required
            type="date"
            value={availableDate}
            onChange={(e) => setAvailableDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-tea-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60"
        >
          {submitting ? 'Declaring...' : '🌱 Declare'}
        </button>
      </form>

      {error && <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <ul className="mt-6 space-y-3">
        {posts.map((post) => (
          <li
            key={post.id}
            className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div>
              <p className="font-semibold">{Number(post.estimatedKg)} KG available</p>
              <p className="text-sm text-gray-500">
                for {new Date(post.availableDate).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[post.status]}`}
              >
                {post.status}
              </span>
              {post.status === 'AVAILABLE' && (
                <>
                  <button
                    onClick={() => handleCollected(post.id)}
                    className="rounded-lg border border-tea-600 px-3 py-1.5 text-sm text-tea-700 hover:bg-tea-50"
                  >
                    Mark collected
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
        {posts.length === 0 && (
          <li className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            No availability declared yet.
          </li>
        )}
      </ul>
    </div>
  );
}
