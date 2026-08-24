import { useEffect, useState } from 'react';
import { ApiRequestError } from '../../api/client';
import { farmerService } from '../../services/tealink';

type FormState = {
  nationalId: string;
  farmName: string;
  farmSizeAcres: string;
  location: string;
  latitude: string;
  longitude: string;
  teaVariety: string;
  mpesaPhone: string;
};

const EMPTY: FormState = {
  nationalId: '',
  farmName: '',
  farmSizeAcres: '',
  location: '',
  latitude: '',
  longitude: '',
  teaVariety: '',
  mpesaPhone: '',
};

export function FarmerProfilePage() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [verification, setVerification] = useState<string>('PENDING');

  useEffect(() => {
    farmerService.getMyProfile().then(({ profile }) => {
      if (!profile) return;
      setVerification(profile.verificationStatus);
      setForm({
        nationalId: profile.nationalId ?? '',
        farmName: profile.farmName ?? '',
        farmSizeAcres: profile.farmSizeAcres ?? '',
        location: profile.location ?? '',
        latitude: profile.latitude?.toString() ?? '',
        longitude: profile.longitude?.toString() ?? '',
        teaVariety: profile.teaVariety ?? '',
        mpesaPhone: profile.mpesaPhone ?? '',
      });
    });
  }, []);

  const update =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        })),
      () => setError('Could not get your location'),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus('');
    setSaving(true);
    try {
      await farmerService.updateMyProfile({
        nationalId: form.nationalId || undefined,
        farmName: form.farmName || undefined,
        farmSizeAcres: form.farmSizeAcres ? Number(form.farmSizeAcres) : undefined,
        location: form.location || undefined,
        latitude: form.latitude ? Number(form.latitude) : undefined,
        longitude: form.longitude ? Number(form.longitude) : undefined,
        teaVariety: form.teaVariety || undefined,
        mpesaPhone: form.mpesaPhone || undefined,
      });
      setStatus('Profile saved');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const badge =
    verification === 'VERIFIED'
      ? 'bg-tea-100 text-tea-800'
      : verification === 'REJECTED'
        ? 'bg-red-100 text-red-700'
        : 'bg-amber-100 text-amber-800';

  const fields = [
    ['nationalId', 'National ID', 'e.g. 12345678'],
    ['farmName', 'Farm name', "e.g. John's Farm"],
    ['farmSizeAcres', 'Farm size (acres)', 'e.g. 4.5'],
    ['location', 'Location', 'e.g. Kapsisywa, Nandi Hills'],
    ['latitude', 'Latitude', '-0.3686'],
    ['longitude', 'Longitude', '35.2833'],
    ['teaVariety', 'Tea variety', 'e.g. TRFK 6/8'],
    ['mpesaPhone', 'M-PESA number', '07XX XXX XXX'],
  ] as const;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Profile</h1>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge}`}>
          {verification}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-500">
        Buyers use this to find you nearby, and payouts go to your M-PESA number.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {savingStatus(status)}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map(([key, label, placeholder]) => (
            <div key={key} className={key === 'location' ? 'sm:col-span-2' : ''}>
              <label htmlFor={key} className="block text-sm font-medium text-gray-700">
                {label}
              </label>
              <input
                id={key}
                value={form[key]}
                onChange={update(key)}
                placeholder={placeholder}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-tea-500 focus:outline-none focus:ring-1 focus:ring-tea-500"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={useMyLocation}
          className="rounded-lg border border-tea-600 px-3 py-1.5 text-sm font-medium text-tea-700 hover:bg-tea-50"
        >
          📍 Use my current location
        </button>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-tea-600 py-2.5 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60 sm:w-auto sm:px-8"
        >
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </div>
  );
}

function savingStatus(text: string) {
  if (!text) return null;
  return <div className="rounded-lg bg-tea-50 px-4 py-3 text-sm text-tea-700">{text}</div>;
}
