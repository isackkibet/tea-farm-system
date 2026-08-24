import { StatCard } from '../../components/StatCard';

export function FarmerDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold">My Farm</h1>
      <p className="mt-1 text-sm text-gray-500">Your farm, tea and earnings at a glance.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tea Available" value="0 KG" sub="Declare availability so buyers find you" />
        <StatCard label="Collections" value="0" sub="Total collections recorded" accent="blue" />
        <StatCard label="Earnings" value="KSh 0" sub="Payments received via M-PESA" accent="green" />
        <StatCard label="Pending Payments" value="KSh 0" sub="Awaiting buyer payout" accent="amber" />
      </div>

      <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <h2 className="text-base font-semibold text-gray-800">Complete your farm profile</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
          Add your farm location, size and M-PESA number so buyers can find you nearby and pay you
          directly. Profile management ships in Phase 2.
        </p>
      </div>
    </div>
  );
}
