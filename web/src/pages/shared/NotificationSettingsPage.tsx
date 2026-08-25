import { useEffect, useState } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { notificationService } from '../../services/tealink';
import type { NotificationPreferences } from '../../types';

const CHANNELS: Array<{
  key: keyof NotificationPreferences;
  icon: string;
  name: string;
  description: string;
}> = [
  { key: 'inAppEnabled', icon: '🔔', name: 'In-App', description: 'Notifications inside TeaLink (always recommended)' },
  { key: 'emailEnabled', icon: '📧', name: 'Email', description: 'Sent to your account email address' },
  { key: 'smsEnabled', icon: '📱', name: 'SMS', description: 'Text messages to your phone (uses quiet hours)' },
  { key: 'pushEnabled', icon: '📲', name: 'Push', description: 'Browser/device push notifications' },
];

const STATUS_STYLES: Record<string, string> = {
  SENT: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
  SKIPPED: 'bg-gray-100 text-gray-500',
};

export function NotificationSettingsPage() {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    notificationService.getPreferences()
      .then(({ prefs, deliveries }) => {
        setPrefs(prefs);
        setDeliveries(deliveries);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function toggle(key: keyof NotificationPreferences) {
    if (!prefs || saving) return;
    const next = { ...prefs, [key]: !prefs[key] } as NotificationPreferences;
    setPrefs(next);
    setSaving(true);
    try {
      await notificationService.updatePreferences({ [key]: next[key] } as any);
      flashSaved();
    } catch {
      setPrefs(prefs);
    } finally {
      setSaving(false);
    }
  }

  async function setQuietHour(key: 'quietStartHour' | 'quietEndHour', value: string) {
    if (!prefs) return;
    const next = { ...prefs, [key]: value === '' ? null : Number(value) };
    setPrefs(next);
    setSaving(true);
    try {
      await notificationService.updatePreferences({ [key]: next[key] });
      flashSaved();
    } catch {
      setPrefs(prefs);
    } finally {
      setSaving(false);
    }
  }

  function flashSaved() {
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }

  if (loading) {
    return <div className="flex items-center justify-center py-20"><p className="text-sm text-gray-400">Loading settings...</p></div>;
  }

  if (!prefs) {
    return <EmptyState icon="⚠️" title="Could not load settings" description="Please try refreshing the page." />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">🔔 Notification Settings</h1>
          <p className="mt-1 text-sm text-gray-500">Choose how TeaLink reaches you</p>
        </div>
        {saving && <span className="text-xs text-gray-400">Saving...</span>}
        {savedFlash && <span className="text-xs font-semibold text-green-600">✓ Saved</span>}
      </div>

      <Card>
        <CardHeader title="Channels" subtitle="Toggle the ways you want to receive notifications" />
        <div className="mt-4 divide-y divide-gray-100">
          {CHANNELS.map((ch) => {
            const enabled = prefs[ch.key] as boolean;
            const disabledToggle = ch.key === 'inAppEnabled';
            return (
              <div key={ch.key} className="flex items-center gap-4 py-4">
                <span className="text-2xl">{ch.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">{ch.name}</p>
                  <p className="text-xs text-gray-500">{ch.description}</p>
                </div>
                <button
                  onClick={() => !disabledToggle && toggle(ch.key)}
                  disabled={disabledToggle}
                  aria-label={`Toggle ${ch.name}`}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    enabled ? 'bg-tea-600' : 'bg-gray-200'
                  } ${disabledToggle ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    enabled ? 'left-[22px]' : 'left-0.5'
                  }`} />
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader title="Quiet Hours" subtitle="SMS notifications are paused during this window" />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="text-sm text-gray-600">From</label>
          <select
            value={prefs.quietStartHour ?? ''}
            onChange={(e) => setQuietHour('quietStartHour', e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">—</option>
            {Array.from({ length: 24 }).map((_, h) => (
              <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
            ))}
          </select>
          <label className="text-sm text-gray-600">to</label>
          <select
            value={prefs.quietEndHour ?? ''}
            onChange={(e) => setQuietHour('quietEndHour', e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">—</option>
            {Array.from({ length: 24 }).map((_, h) => (
              <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
            ))}
          </select>
          {prefs.quietStartHour != null && prefs.quietEndHour != null && (
            <button
              onClick={() => { setQuietHour('quietStartHour', ''); setQuietHour('quietEndHour', ''); }}
              className="text-xs text-tea-600 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Recent Deliveries"
          subtitle={deliveries.length > 0 ? `Last ${deliveries.length} multi-channel deliveries` : undefined}
        />
        {deliveries.length === 0 ? (
          <EmptyState icon="📮" title="No deliveries yet" description="Multi-channel deliveries will appear here." />
        ) : (
          <div className="mt-3 space-y-2">
            {deliveries.map((d) => (
              <div key={d.id} className="rounded-lg border border-gray-100 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-gray-900">{d.title}</p>
                  <p className="shrink-0 text-xs text-gray-400">{new Date(d.createdAt).toLocaleString()}</p>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {d.deliveries.map((dl: any, i: number) => (
                    <span key={i} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[dl.status] ?? STATUS_STYLES.SKIPPED}`} title={dl.detail}>
                      {dl.channel}
                    </span>
                  ))}                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
