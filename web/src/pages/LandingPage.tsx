import { Link } from 'react-router';
import { useAuth } from '../context/auth-context';
import { dashboardPathForRole } from '../components/RequireAuth';

const features = [
  { title: 'Farm Map', desc: 'Every farm plotted on GPS. Buyers see distance, direction and what is available before driving out.' },
  { title: 'M-PESA Payments', desc: 'STK push from buyer to farmer. No cash handling, no IOUs. Payment confirmed on the spot.' },
  { title: 'Worker Tracking', desc: 'Mark who showed up, how much each person plucked, and what they have earned versus what they have been paid.' },
  { title: 'Production Logs', desc: 'Which field, which worker, which factory, how many KG. Recorded daily, searchable forever.' },
  { title: 'Factory Pricing', desc: 'Set different rates per factory. Bonus is calculated automatically as factory price minus worker rate.' },
  { title: 'Transport', desc: 'Track lorries from farm to factory. Loading time, delivery weight, route -- all in one place.' },
  { title: 'Worker Payments', desc: 'Running balance per worker: total earned, total paid, amount outstanding. Updated as payments come in.' },
  { title: 'Collection Requests', desc: 'Buyers request tea from a farmer. Farmer accepts or declines. Both sides see the status in real time.' },
  { title: 'Ratings', desc: 'After each transaction, farmer and buyer rate each other. Builds trust over repeated deals.' },
];

export function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.jpg" alt="TeaLink" className="h-8 w-8 rounded-lg object-cover" />
            <span className="text-base font-bold">TeaLink</span>
          </Link>
          <nav className="flex items-center gap-2">
            <a href="#features" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 sm:block">Features</a>
            <a href="#how-it-works" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 sm:block">How it works</a>
            {!loading && user ? (
              <Link
                to={dashboardPathForRole(user.role)}
                className="rounded-lg bg-tea-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-tea-700"
              >
                Dashboard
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
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-32">
        <div className="absolute inset-0 z-0">
          <img src="/hero-bg.jpg" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/50" />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <p className="text-sm font-medium text-tea-300">Tea farm management from anywhere</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Know what your farm is doing,
            <br />
            <span className="text-tea-300">even when you are not there.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-gray-200">
            Record daily plucking, track worker earnings, set factory prices
            and manage transport -- all from a browser. Buyers find nearby
            farms on a map and pay via M-PESA.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="w-full rounded-lg bg-tea-600 px-8 py-3 text-sm font-semibold text-white shadow-lg hover:bg-tea-700 sm:w-auto"
            >
              Start for free
            </Link>
            <Link
              to="/login"
              className="w-full rounded-lg bg-white/80 px-8 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:bg-white sm:w-auto"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="border-t border-gray-100 bg-gray-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-bold">Who it is for</h2>
          <p className="mt-2 text-sm text-gray-500">Three roles, one system.</p>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <p className="text-sm font-bold text-tea-600">Farmers</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                You register your farm, add workers, and record who plucked
                how many KG each day. Set factory prices, track bonuses,
                see worker balances. Works on your phone or laptop, from
                anywhere.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-tea-600">Buyers</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Open the map, see which farms near you have tea available.
                Request a collection, arrange transport, pay the farmer
                through STK push. No phone calls, no middlemen.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-tea-600">Pluckers</p>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Browse plucking jobs posted by farmers in your area. Apply
                directly, get hired, track your schedule. See your earnings
                build up over time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-gray-100 bg-white px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-bold">How it works</h2>
          <p className="mt-2 text-sm text-gray-500">Three steps to get started.</p>
          <div className="mt-8 grid grid-cols-1 gap-10 sm:grid-cols-3">
            <div>
              <span className="text-3xl font-extrabold text-tea-200">01</span>
              <h3 className="mt-2 font-bold">Create your account</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                Sign up as a Farmer, Buyer or Plucker. Name, email,
                phone number. Takes about a minute.
              </p>
            </div>
            <div>
              <span className="text-3xl font-extrabold text-tea-200">02</span>
              <h3 className="mt-2 font-bold">Set it up</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                Farmers add their farm, set GPS coordinates, invite
                workers. Buyers and pluckers fill in their profiles.
              </p>
            </div>
            <div>
              <span className="text-3xl font-extrabold text-tea-200">03</span>
              <h3 className="mt-2 font-bold">Start using it</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                Record production, browse the map, find work. Every
                transaction is logged and visible on your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What it does */}
      <section id="features" className="relative border-t border-gray-100 px-4 py-16 sm:px-6">
        <div className="absolute inset-0 z-0">
          <img src="/features-bg.jpg" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/50" />
        </div>
        <div className="relative z-10 mx-auto max-w-6xl">
          <h2 className="text-2xl font-bold text-white">What it does</h2>
          <p className="mt-2 text-sm text-gray-200">Every part of the tea supply chain, tracked in one place.</p>
          <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title}>
                <p className="text-sm font-semibold text-white">{f.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-200">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Remote management */}
      <section className="border-t border-gray-100 bg-white px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-bold">Run your farm from abroad</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-500">
            Own a tea farm in Kenya but live in the US, UK or elsewhere?
            Your manager on the ground logs attendance and production
            daily. You open your dashboard and see exactly what happened
            -- who plucked, how much went to which factory, and what
            bonus was earned.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <p className="text-sm font-bold text-gray-900">Manager does the daily work</p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Marks worker attendance each morning</li>
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Enters KG plucked by each worker end of day</li>
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Adds new workers and assigns them to fields</li>
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Updates transport and delivery status</li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">Owner sees it all</p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Total KG today, this week, this month</li>
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Worker balances and bonuses earned</li>
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Factory breakdowns showing where tea went</li>
                <li className="flex gap-2"><span className="text-tea-500 font-bold">+</span> Payment history and outstanding amounts</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-gray-100 bg-tea-700 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-white">Try it for your farm</h2>
          <p className="mt-3 text-tea-100">
            Free to sign up. No card needed.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="w-full rounded-lg bg-white px-8 py-3 text-sm font-bold text-tea-700 hover:bg-tea-50 sm:w-auto"
            >
              Create account
            </Link>
            <Link
              to="/login"
              className="w-full rounded-lg px-8 py-3 text-sm font-semibold text-white hover:bg-tea-600 sm:w-auto"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-gray-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <img src="/logo.jpg" alt="TeaLink" className="h-7 w-7 rounded-lg object-cover" />
                <span className="text-sm font-bold">TeaLink</span>
              </div>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-gray-500">
                Manage tea farms in Kenya from a browser. Track workers,
                production, payments and transport without paper records.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-700">Product</h4>
              <ul className="mt-3 space-y-2 text-xs text-gray-500">
                <li><a href="#features" className="hover:text-tea-600 transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-tea-600 transition-colors">How it works</a></li>
                <li><Link to="/register" className="hover:text-tea-600 transition-colors">Create account</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-700">Contact</h4>
              <ul className="mt-3 space-y-2 text-xs text-gray-500">
                <li><Link to="/login" className="hover:text-tea-600 transition-colors">Sign in</Link></li>
                <li><span className="text-gray-400">support@tealink.co.ke</span></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-gray-200 pt-6 text-center">
            <p className="text-xs text-gray-400">
              &copy; {new Date().getFullYear()} TeaLink. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
