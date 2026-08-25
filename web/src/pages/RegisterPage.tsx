import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiRequestError } from '../api/client';
import { useAuth } from '../context/auth-context';
import { dashboardPathForRole } from '../components/RequireAuth';
import type { RegisterPayload } from '../services/auth';

const ROLES = [
  { value: 'FARMER' as const, label: 'Farmer', description: 'I grow and sell tea' },
  { value: 'BUYER' as const, label: 'Tea Buyer', description: 'I buy tea from farmers' },
  { value: 'PLUCKER' as const, label: 'Tea Plucker', description: 'I pluck tea for farmers' },
  { value: 'MANAGER' as const, label: 'Manager', description: 'I manage a farm for an owner' },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [role, setRole] = useState<RegisterPayload['role']>('FARMER');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSubmitting(true);
    try {
      const user = await register({ ...form, role });
      navigate(dashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
        if (err.details) setFieldErrors(err.details);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-tea-600 text-2xl font-bold text-white">
            T
          </span>
          <h1 className="mt-4 text-2xl font-bold">Join TeaLink</h1>
          <p className="mt-1 text-sm text-gray-500">Create your account</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          {error && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <fieldset>
            <legend className="mb-2 block text-sm font-medium text-gray-700">I am a...</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  title={r.description}
                  className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    role === r.value
                      ? 'border-tea-600 bg-tea-50 text-tea-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </fieldset>

          {(
            [
              ['name', 'Full name', 'Jane Doe', 'text'],
              ['email', 'Email', 'you@example.com', 'email'],
              ['phone', 'Phone (M-PESA)', '07XX XXX XXX', 'tel'],
              ['password', 'Password', 'Minimum 8 characters', 'password'],
            ] as const
          ).map(([key, label, placeholder, type]) => (
            <div key={key}>
              <label htmlFor={key} className="block text-sm font-medium text-gray-700">
                {label}
              </label>
              <input
                id={key}
                type={type}
                required
                value={form[key]}
                onChange={update(key)}
                placeholder={placeholder}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-tea-500 focus:outline-none focus:ring-1 focus:ring-tea-500"
              />
              {fieldErrors[key] && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors[key][0]}</p>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-tea-600 py-2.5 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>

          <p className="text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-tea-600 hover:text-tea-700">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
