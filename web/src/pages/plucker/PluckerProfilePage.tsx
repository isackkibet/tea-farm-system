import { useEffect, useState } from 'react';
import { pluckerService } from '../../services/tealink';
import type { PluckerProfile } from '../../types';

export function PluckerProfilePage() {
  const [profile, setProfile] = useState<PluckerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    experienceYears: 0,
    dailyCapacityKg: 0,
    location: '',
    mpesaPhone: '',
    available: true,
  });

  useEffect(() => {
    pluckerService.getMyProfile().then((res) => {
      if (res.profile) {
        setProfile(res.profile);
        setForm({
          experienceYears: res.profile.experienceYears,
          dailyCapacityKg: Number(res.profile.dailyCapacityKg),
          location: res.profile.location ?? '',
          mpesaPhone: res.profile.mpesaPhone ?? '',
          available: res.profile.available,
        });
      }
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await pluckerService.updateMyProfile(form);
      setProfile(res.profile);
    } catch { /* */ } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-gray-400">Loading...</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">My Plucker Profile</h1>
      <p className="mt-1 text-sm text-gray-500">Manage your skills and availability for tea plucking jobs.</p>

      <form onSubmit={handleSave} className="mt-6 space-y-4 rounded-xl border border-gray-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Years of Experience</label>
            <input type="number" value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: +e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" min={0} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Daily Capacity (kg)</label>
            <input type="number" value={form.dailyCapacityKg} onChange={(e) => setForm({ ...form, dailyCapacityKg: +e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" min={0} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Location</label>
            <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">M-PESA Phone</label>
            <input type="tel" value={form.mpesaPhone} onChange={(e) => setForm({ ...form, mpesaPhone: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="0712345678" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })}
            className="h-4 w-4 rounded text-tea-600" />
          <label className="text-sm font-medium text-gray-700">Available for jobs</label>
        </div>
        <button type="submit" disabled={saving}
          className="rounded-lg bg-tea-600 px-5 py-2 text-sm font-semibold text-white hover:bg-tea-700 disabled:opacity-60">
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {profile && (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="font-bold text-gray-900">Stats</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Rating</p>
              <p className="font-semibold">{profile.rating.toFixed(1)} / 5</p>
            </div>
            <div>
              <p className="text-gray-500">Verified</p>
              <p className="font-semibold">{profile.verified ? 'Yes' : 'No'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
