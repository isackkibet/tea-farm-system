import { Link } from 'react-router';
import { useAuth } from '../context/auth-context';
import { dashboardPathForRole } from '../components/RequireAuth';

const roles = [
  {
    emoji: '👨‍🌾',
    title: 'For Farmers',
    description:
      'List your tea and let nearby buyers find you. Get paid securely via M-PESA. Hire pluckers when you need extra hands.',
    cta: 'Start as a Farmer',
    href: '/register',
  },
  {
    emoji: '🧑‍💼',
    title: 'For Buyers',
    description:
      'Discover available tea near your location. Request collections, track payments and view detailed purchasing reports.',
    cta: 'Start as a Buyer',
    href: '/register',
  },
  {
    emoji: '👷',
    title: 'For Pluckers',
    description:
      'Find tea-plucking jobs near you. Apply directly to farmers. Track your schedule, earnings and ratings in one place.',
    cta: 'Find Work',
    href: '/register',
  },
];

const features = [
  { icon: '📍', label: 'Location-based discovery', desc: 'Find farmers and jobs near you using GPS distance sorting.' },
  { icon: '💰', label: 'M-PESA payments', desc: 'Secure Paystack-powered STK push directly to any M-PESA number.' },
  { icon: '✅', label: 'Verified profiles', desc: 'Admin-vetted farmers and pluckers so you always know who you are dealing with.' },
  { icon: '📦', label: 'Collection tracking', desc: 'Log every tea collection with weight, price and payment status.' },
  { icon: '⭐', label: 'Ratings & reviews', desc: 'Farmers and buyers rate each other to build trust over time.' },
  { icon: '🔔', label: 'Real-time notifications', desc: 'Get notified instantly when a buyer requests your tea or a payment lands.' },
];

const stats = [
  { value: '3 roles', label: 'Farmers, Buyers & Pluckers' },
  { value: 'M-PESA', label: 'Secure local payments' },
  { value: 'GPS', label: 'Distance-based discovery' },
  { value: 'KES', label: 'Kenyan shilling pricing' },
];

export function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* ── Nav ── */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tea-600 text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold">TeaLink</span>
          </Link>
          <nav className="flex items-center gap-2">
            {!loading && user ? (
              <Link
                to={dashboardPathForRole(user.role)}
                className="rounded-lg bg-tea-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-tea-700"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-tea-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-tea-700"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-tea-50 to-white px-4 pb-20 pt-20 sm:px-6 sm:pb-28 sm:pt-28">
        {/* decorative blobs */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-tea-100 opacity-50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-tea-200 opacity-30 blur-3xl" />

        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-tea-100 px-3 py-1 text-xs font-semibold text-tea-700">
            🌱 Kenya's tea marketplace
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Find tea and tea workers{' '}
            <span className="text-tea-600">near you.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-gray-500">
            TeaLink connects farmers, buyers and pluckers in one simple platform — with location-based discovery and
            secure M-PESA payments built in.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="w-full rounded-xl bg-tea-600 px-8 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-tea-700 sm:w-auto"
            >
              Get started — it's free
            </Link>
            <Link
              to="/login"
              className="w-full rounded-xl border border-gray-200 bg-white px-8 py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:w-auto"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Mini stat bar */}
        <div className="mx-auto mt-16 max-w-2xl">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-gray-100 bg-white px-4 py-4 text-center shadow-sm">
                <dt className="text-xl font-bold text-tea-700">{s.value}</dt>
                <dd className="mt-1 text-xs text-gray-500">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Role cards ── */}
      <section className="bg-gray-50 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold">Built for everyone in the tea chain</h2>
            <p className="mt-3 text-gray-500">One platform. Three different experiences.</p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {roles.map((r) => (
              <div
                key={r.title}
                className="flex flex-col rounded-2xl border border-gray-200 bg-white p-7 shadow-sm transition-shadow hover:shadow-md"
              >
                <span className="text-4xl" role="img" aria-label={r.title}>{r.emoji}</span>
                <h3 className="mt-4 text-lg font-bold">{r.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-500">{r.description}</p>
                <Link
                  to={r.href}
                  className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-tea-600 hover:text-tea-700"
                >
                  {r.cta} →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features grid ── */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold">Everything you need</h2>
            <p className="mt-3 text-gray-500">From tea discovery to payment — all in one place.</p>
          </div>

          <dl className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.label} className="flex gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                <span className="mt-0.5 text-2xl shrink-0" role="img" aria-hidden="true">{f.icon}</span>
                <div>
                  <dt className="text-sm font-semibold">{f.label}</dt>
                  <dd className="mt-1 text-sm text-gray-500">{f.desc}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── CTA banner ── */}
      <section className="bg-tea-700 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-white">Ready to connect?</h2>
          <p className="mt-3 text-tea-100">
            Join farmers, buyers and pluckers already using TeaLink to simplify their tea business.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="w-full rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-tea-700 hover:bg-tea-50 sm:w-auto"
            >
              Create free account
            </Link>
            <Link
              to="/login"
              className="w-full rounded-xl border border-tea-500 px-8 py-3.5 text-sm font-semibold text-white hover:bg-tea-600 sm:w-auto"
            >
              I already have an account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-tea-600 text-xs font-bold text-white">
              T
            </span>
            <span className="text-sm font-semibold">TeaLink</span>
          </div>
          <p className="text-xs text-gray-400">
            Connecting Kenya's tea farmers, buyers and pluckers.
          </p>
          <nav className="flex gap-4 text-xs text-gray-400">
            <Link to="/login" className="hover:text-gray-600">Sign in</Link>
            <Link to="/register" className="hover:text-gray-600">Register</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
