import { StatCard } from '../../components/StatCard';
import { useEffect, useState } from 'react';
import { api } from '../../api/client';

interface UsersResponse {
  pagination: { total: number };
}

export function AdminDashboard() {
  const [totalUsers, setTotalUsers] = useState<number | null>(null);

  useEffect(() => {
    api<UsersResponse>('/users?page=1&limit=1')
      .then((res) => setTotalUsers(res.pagination.total))
      .catch(() => setTotalUsers(null));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">System Overview</h1>
      <p className="mt-1 text-sm text-gray-500">Platform-wide statistics.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Users" value={totalUsers === null ? '…' : String(totalUsers)} sub="Farmers, buyers and pluckers" />
        <StatCard label="Tea Collected" value="0 KG" sub="Arrives with collections module" accent="blue" />
        <StatCard label="Payments Processed" value="KSh 0" sub="Via Paystack M-PESA" accent="amber" />
        <StatCard label="Open Disputes" value="0" sub="Reports requiring attention" accent="red" />
      </div>

      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Quick Actions
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="/admin/users"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Manage users
          </a>
          <span className="cursor-not-allowed rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-400">
            Verify accounts (Phase 5+)
          </span>
          <span className="cursor-not-allowed rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-400">
            Investigate failed payments (Phase 4)
          </span>
        </div>
      </div>
    </div>
  );
}
