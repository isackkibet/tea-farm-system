import { Link } from 'react-router';
import { useAuth } from '../context/auth-context';
import { dashboardPathForRole } from '../components/RequireAuth';

const roles = [
  {
    emoji: '👨‍🌾',
    title: 'For Farmers',
    description:
      'List your tea and let nearby buyers find you. Get paid securely via M-PESA. Manage your workers, attendance and production remotely.',
    cta: 'Start as a Farmer',
    href: '/register',
  },
  {
    emoji: '🧑‍💼',
    title: 'For Buyers',
    description:
      'Discover available tea near your location on an interactive map. Request collections, track payments and view detailed purchasing reports.',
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
  { icon: '🗺️', label: 'Nearby Map Discovery', desc: 'Interactive map showing farmers, buyers and pluckers sorted by GPS distance.' },
  { icon: '💰', label: 'M-PESA Payments', desc: 'Secure Paystack-powered STK push directly to any M-PESA number in Kenya.' },
  { icon: '✅', label: 'Verified Profiles', desc: 'Admin-vetted farmers and pluckers so you always know who you are dealing with.' },
  { icon: '📦', label: 'Collection Tracking', desc: 'Log every tea collection with weight, price and payment status in real time.' },
  { icon: '👷', label: 'Worker Management', desc: 'Track daily attendance, record KG per worker and calculate earnings automatically.' },
  { icon: '🔔', label: 'Real-time Notifications', desc: 'Get notified instantly when a buyer requests your tea or a payment lands.' },
  { icon: '📊', label: 'Production Reports', desc: 'See daily, weekly and monthly production summaries with per-worker breakdowns.' },
  { icon: '💳', label: 'Payment Approvals', desc: 'Review and approve worker payments before they are processed via M-PESA.' },
  { icon: '⭐', label: 'Ratings & Reviews', desc: 'Farmers and buyers rate each other to build trust over time.' },
];

const howItWorks = [
  {
    step: '1',
    title: 'Create your account',
    description: 'Sign up as a Farmer, Buyer or Plucker. It takes less than a minute.',
    icon: '📝',
  },
  {
    step: '2',
    title: 'Set up your profile',
    description: 'Add your farm location, phone number and M-PESA details so others can find and pay you.',
    icon: '👤',
  },
  {
    step: '3',
    title: 'Connect with your network',
    description: 'Farmers list tea, buyers discover nearby farms on the map, pluckers find work.',
    icon: '🤝',
  },
  {
    step: '4',
    title: 'Manage & get paid',
    description: 'Record collections, track production, approve payments and receive money via M-PESA.',
    icon: '💰',
  },
];

const stats = [
  { value: '4 Roles', label: 'Farmers, Buyers, Pluckers & Admin' },
  { value: 'M-PESA', label: 'Secure local payments via Paystack' },
  { value: 'GPS Maps', label: 'Distance-based discovery' },
  { value: 'Remote', label: 'Manage your farm from anywhere' },
];

const remoteFeatures = [
  { icon: '🌍', label: 'Manage from anywhere', desc: 'Nairobi, USA or anywhere — your farm data is always accessible.' },
  { icon: '👷', label: 'Worker oversight', desc: 'See who is working today, their KG and attendance in real time.' },
  { icon: '📊', label: 'Live dashboards', desc: 'Production stats, expenses and payments updated as data is recorded.' },
  { icon: '💳', label: 'Payment control', desc: 'Review and approve all payments before money leaves your account.' },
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
            <a href="#features" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 sm:block">Features</a>
            <a href="#how-it-works" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 sm:block">How it works</a>
            <a href="#remote" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 sm:block">Remote</a>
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
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-tea-100 opacity-50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-tea-200 opacity-30 blur-3xl" />

        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-tea-100 px-3 py-1 text-xs font-semibold text-tea-700">
            🌱 Kenya's remote tea-farm management platform
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Manage your tea farm{' '}
            <span className="text-tea-600">from anywhere.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-gray-500">
            TeaLink connects farmers, buyers and pluckers in one simple platform — with GPS maps,
            M-PESA payments and remote farm operations built in.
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

      {/* ── How it works ── */}
      <section id="how-it-works" className="bg-gray-50 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-3xl font-bold">How it works</h2>
            <p className="mt-3 text-gray-500">Four simple steps to get started.</p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((h) => (
              <div key={h.step} className="relative rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
                <span className="text-4xl" role="img" aria-hidden="true">{h.icon}</span>
                <div className="absolute -top-3 left-6 flex h-7 w-7 items-center justify-center rounded-full bg-tea-600 text-xs font-bold text-white">
                  {h.step}
                </div>
                <h3 className="mt-4 text-lg font-bold">{h.title}</h3>
                <p className="mt-2 text-sm text-gray-500">{h.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Role cards ── */}
      <section className="px-4 py-20 sm:px-6">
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

      {/* ── Remote Management ── */}
      <section id="remote" className="bg-gray-50 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-tea-100 px-3 py-1 text-xs font-semibold text-tea-700">
                🌍 Remote Farm Management
              </span>
              <h2 className="mt-4 text-3xl font-bold">Manage your Kenya farm from anywhere</h2>
              <p className="mt-4 text-gray-500">
                Whether you're in Nairobi or the USA, TeaLink gives you real-time visibility into your farm.
                Record daily KG, track worker attendance, approve payments — all from your web dashboard.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {remoteFeatures.map((f) => (
                  <div key={f.label} className="flex gap-3 rounded-xl bg-white p-4 shadow-sm">
                    <span className="text-2xl">{f.icon}</span>
                    <div>
                      <p className="text-sm font-semibold">{f.label}</p>
                      <p className="mt-1 text-xs text-gray-500">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-center">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tea-600 text-sm font-bold text-white">T</span>
                  <span className="text-sm font-bold">Farm Dashboard</span>
                </div>
                <div className="space-y-3">
                  {[
                    { label: 'Tea collected today', value: '1,284 KG', color: 'text-tea-700' },
                    { label: 'Workers active', value: '38', color: 'text-blue-700' },
                    { label: 'Farmer purchases', value: 'KSh 32,450', color: 'text-amber-700' },
                    { label: 'Pending payments', value: 'KSh 14,200', color: 'text-red-700' },
                  ].map((s) => (
                    <div key={s.label} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                      <span className="text-xs text-gray-500">{s.label}</span>
                      <span className={`text-sm font-bold ${s.color}`}>{s.value}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-center">
                  <p className="text-xs text-gray-400">👷 Workers online now</p>
                  <div className="mt-2 flex justify-center gap-1">
                    {['John', 'Mary', 'Peter', 'Sarah'].map((w) => (
                      <span key={w} className="rounded-full bg-tea-100 px-2 py-0.5 text-[10px] font-semibold text-tea-700">{w}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features grid ── */}
      <section id="features" className="px-4 py-20 sm:px-6">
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
      <footer className="border-t border-gray-100 bg-gray-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-tea-600 text-xs font-bold text-white">T</span>
                <span className="text-sm font-bold">TeaLink</span>
              </div>
              <p className="mt-3 max-w-xs text-xs text-gray-500">
                Connecting Kenya's tea farmers, buyers and pluckers. Manage your tea farm from anywhere in the world.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-700">Product</h4>
              <ul className="mt-3 space-y-2 text-xs text-gray-500">
                <li><a href="#features" className="hover:text-tea-600">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-tea-600">How it works</a></li>
                <li><a href="#remote" className="hover:text-tea-600">Remote management</a></li>
                <li><Link to="/register" className="hover:text-tea-600">Get started</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-700">Account</h4>
              <ul className="mt-3 space-y-2 text-xs text-gray-500">
                <li><Link to="/login" className="hover:text-tea-600">Sign in</Link></li>
                <li><Link to="/register" className="hover:text-tea-600">Create account</Link></li>
                <li><span className="text-gray-400">support@tealink.co.ke</span></li>
                <li><span className="text-gray-400">+254 700 000 000</span></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-gray-200 pt-6 text-center">
            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} TeaLink. All rights reserved. Built for Kenya's tea industry.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
