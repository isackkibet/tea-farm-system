import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { api } from '../../api/client';

interface Notification {
  id: string;
  title: string;
  body: string;
  type: string | null;
  read: boolean;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
}

const NOTIF_CONFIG: Record<string, { icon: string; color: string }> = {
  COLLECTION_REQUEST: { icon: '📥', color: 'blue' },
  REQUEST_ACCEPTED: { icon: '✅', color: 'green' },
  REQUEST_REJECTED: { icon: '❌', color: 'red' },
  BUYER_ON_THE_WAY: { icon: '🚚', color: 'amber' },
  TEA_COLLECTED: { icon: '📦', color: 'green' },
  PAYMENT_SUCCESSFUL: { icon: '💰', color: 'green' },
  PAYMENT_FAILED: { icon: '⚠️', color: 'red' },
  NEW_JOB: { icon: '👷', color: 'blue' },
  JOB_APPLICATION: { icon: '📝', color: 'amber' },
  APPLICATION_ACCEPTED: { icon: '🎉', color: 'green' },
  APPLICATION_REJECTED: { icon: '❌', color: 'red' },
  JOB_COMPLETED: { icon: '✅', color: 'green' },
  RATING_RECEIVED: { icon: '⭐', color: 'amber' },
  SYSTEM: { icon: '🔔', color: 'gray' },
};

const ALL_TYPES = [
  'ALL',
  'COLLECTION',
  'PAYMENT',
  'JOB',
  'APPLICATION',
];

function notificationMatchesFilter(n: Notification, filter: string) {
  if (filter === 'ALL') return true;
  const t = (n.type ?? '').toUpperCase();
  if (filter === 'COLLECTION') return t.includes('COLLECTION') || t.includes('COLLECTED') || t.includes('REQUEST');
  if (filter === 'PAYMENT') return t.includes('PAYMENT');
  if (filter === 'JOB') return t.includes('JOB') && !t.includes('APPLICATION');
  if (filter === 'APPLICATION') return t.includes('APPLICATION');
  return true;
}

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api<{ notifications: Notification[]; unreadCount: number }>('/notifications');
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api(`/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // silent
    }
  };

  const markAllRead = async () => {
    try {
      await api('/notifications/mark-all-read', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // silent
    }
  };

  const filtered = notifications.filter((n) => notificationMatchesFilter(n, filter));

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">🔔 Notifications</h1>
          <p className="mt-1 text-sm text-gray-500">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
              : 'You\'re all caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={markAllRead} variant="secondary" size="sm">
            Mark all as read
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {ALL_TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              filter === t
                ? 'bg-tea-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Notification List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="No notifications"
          description={
            filter === 'ALL'
              ? "You'll be notified when something happens."
              : `No ${filter.toLowerCase()} notifications.`
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => {
            const config = NOTIF_CONFIG[n.type ?? 'SYSTEM'] ?? NOTIF_CONFIG.SYSTEM;
            return (
              <button
                key={n.id}
                onClick={() => !n.read && markAsRead(n.id)}
                className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all hover:shadow-md ${
                  !n.read
                    ? 'border-tea-200 bg-tea-50/50 hover:bg-tea-50'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-${config.color}-100`}>
                  <span className="text-xl">{config.icon}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className={`text-sm ${!n.read ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                      {n.title}
                    </p>
                    {!n.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-tea-500" />
                    )}
                    <Badge variant={config.color as any}>
                      {(n.type ?? 'system').replace(/_/g, ' ').toLowerCase()}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-gray-500">{n.body}</p>
                  <p className="mt-2 text-xs text-gray-400">
                    {new Date(n.createdAt).toLocaleDateString()} at{' '}
                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
