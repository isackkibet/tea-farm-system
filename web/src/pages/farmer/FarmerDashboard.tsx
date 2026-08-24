import { useEffect, useState } from 'react';
import { StatCard } from '../../components/StatCard';
import { farmerService, teaService } from '../../services/tealink';
import type { TeaAvailability } from '../../types';

export function FarmerDashboard() {
  const [posts, setPosts] = useState<TeaAvailability[]>([]);
  const [profileComplete, setProfileComplete] = useState(false);

  useEffect(() => {
    Promise.all([teaService.myAvailability(), farmerService.getMyProfile()])
      .then(([availabilityRes, profileRes]) => {
        setPosts(availabilityRes.availability);
        const p = profileRes.profile;
        setProfileComplete(Boolean(p?.farmName && p?.location && p?.mpesaPhone));
      })
      .catch(() => undefined);
  }, []);

  const activeKg = posts
    .filter((p) => p.status === 'AVAILABLE' || p.status === 'RESERVED')
    .reduce((sum, p) => sum + Number(p.estimatedKg), 0);

  return (
    <div>
      <h1 className="text-2xl font-bold">My Farm</h1>
      <p className="mt-1 text-sm text-gray-500">Your farm, tea and earnings at a glance.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tea Available" value={`${activeKg} KG`} sub="Visible to nearby buyers" />
        <StatCard label="Active Posts" value={String(posts.filter((p) => p.status !== 'EXPIRED').length)} sub="Availability declarations" accent="blue" />
        <StatCard label="Collections" value="0" sub="Arrives with Phase 3" accent="amber" />
        <StatCard label="Earnings" value="KSh 0" sub="Payments received via M-PESA" accent="green" />
      </div>

      {!profileComplete ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-gray-800">Complete your farm profile</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            Add your farm location and M-PESA number so buyers can find you nearby and pay you
            directly.
          </p>
          <a
            href="/farmer/profile"
            className="mt-4 inline-block rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700"
          >
            Set up profile →
          </a>
        </div>
      ) : (
        <div className="mt-8 rounded-xl bg-tea-50 p-6">
          <p className="text-sm text-tea-800">
            ✓ Profile set up — buyers can find you. Declare availability to appear in their search.
          </p>
        </div>
      )}
    </div>
  );
}
