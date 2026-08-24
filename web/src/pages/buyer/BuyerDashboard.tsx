import { StatCard } from '../../components/StatCard';

const TEA_AVAILABLE = [
  { name: 'John Kiptoo', kg: '—', distance: '1.8 KM' },
  { name: 'Mary Wanjiku', kg: '—', distance: '2.4 KM' },
  { name: 'Peter Otieno', kg: '—', distance: '4.1 KM' },
];

export function BuyerDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Good day 👋</h1>
      <p className="mt-1 text-sm text-gray-500">Here is your buying overview.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tea Purchased" value="0 KG" sub="Live data arrives with collections module" />
        <StatCard label="Money Spent" value="KSh 0" sub="Live data arrives with collections module" accent="blue" />
        <StatCard label="Farmers" value="0" sub="Farmers you have bought from" accent="amber" />
        <StatCard label="Pending Payments" value="KSh 0" sub="Collections awaiting payout" accent="red" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            🌱 Tea Available Nearby
          </h2>
          <ul className="mt-4 divide-y divide-gray-100">
            {TEA_AVAILABLE.map((f) => (
              <li key={f.name} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium">{f.name}</span>
                <span className="flex items-center gap-6 text-gray-500">
                  <span>{f.kg}</span>
                  <span>📍 {f.distance}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            🚚 Collections
          </h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-amber-50 py-4">
              <p className="text-xl font-bold">0</p>
              <p className="text-xs text-amber-700">Pending</p>
            </div>
            <div className="rounded-lg bg-blue-50 py-4">
              <p className="text-xl font-bold">0</p>
              <p className="text-xs text-blue-700">Accepted</p>
            </div>
            <div className="rounded-lg bg-tea-50 py-4">
              <p className="text-xl font-bold">0</p>
              <p className="text-xs text-tea-700">Completed</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
