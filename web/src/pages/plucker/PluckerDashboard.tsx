import { StatCard } from '../../components/StatCard';

export function PluckerDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Plucking Work</h1>
      <p className="mt-1 text-sm text-gray-500">Find jobs near you and track your work.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Your Rating" value="—" sub="Ratings appear after completed jobs" />
        <StatCard label="Open Jobs Nearby" value="0" sub="Jobs posted by farmers" accent="blue" />
        <StatCard label="Applications" value="0" sub="Jobs you applied for" accent="amber" />
        <StatCard label="Completed Jobs" value="0" sub="Finished assignments" accent="green" />
      </div>

      <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <h2 className="text-base font-semibold text-gray-800">Set your availability</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
          Add your experience, daily capacity and location so farmers can find and hire you. The
          plucker marketplace ships in Phase 5.
        </p>
      </div>
    </div>
  );
}
