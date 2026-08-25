import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/auth-context';
import { api } from '../api/client';
import { useRealtime } from '../hooks/useRealtime';

interface Notification {
  id: string;
  title: string;
  body: string;
  type: string | null;
  read: boolean;
  createdAt: string;
}

const NOTIF_ICONS: Record<string, string> = {
  COLLECTION_REQUEST: '📥',
  REQUEST_ACCEPTED: '✅',
  REQUEST_REJECTED: '❌',
  BUYER_ON_THE_WAY: '🚚',
  TEA_COLLECTED: '📦',
  PAYMENT_SUCCESSFUL: '💰',
  PAYMENT_FAILED: '⚠️',
  NEW_JOB: '👷',
  JOB_APPLICATION: '📝',
  APPLICATION_ACCEPTED: '🎉',
  APPLICATION_REJECTED: '❌',
  JOB_COMPLETED: '✅',
  RATING_RECEIVED: '⭐',
  SYSTEM: '🔔',
};

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<Notification | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRealtime((payload) => {
    if (payload?.id && payload?.title) {
      setNotifications((prev) => [{ ...payload, read: false }, ...prev].slice(0, 15));
      setUnreadCount((prev) => prev + 1);
      setToast(payload as Notification);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 5000);
    }
  });

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api<{ notifications: Notification[]; unreadCount: number }>('/notifications');
      setNotifications(res.notifications.slice(0, 15));
      setUnreadCount(res.unreadCount);
    } catch {
      // silent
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
      setLoading(true);
      await api('/notifications/mark-all-read', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const rolePrefix = user?.role?.toLowerCase() ?? 'farmer';

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {live && (
          <span className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full bg-green-500 ring-2 ring-white" title="Live" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 max-h-96 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl sm:w-96">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                disabled={loading}
                className="text-xs font-medium text-tea-600 hover:text-tea-700"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <span className="text-3xl">🔔</span>
                <p className="mt-2 text-sm text-gray-500">No notifications yet</p>
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    markAsRead(n.id);
                    if (n.type) navigate(`/${rolePrefix}/notifications`);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                    !n.read ? 'bg-tea-50/50' : ''
                  }`}
                >
                  <span className="mt-0.5 text-lg">
                    {NOTIF_ICONS[n.type ?? 'SYSTEM'] ?? '🔔'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm ${!n.read ? 'font-bold' : 'font-medium'} text-gray-900 truncate`}>
                        {n.title}
                      </p>
                      {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-tea-500" />}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500 line-clamp-2">{n.body}</p>
                    <p className="mt-1 text-[10px] text-gray-400">
                      {new Date(n.createdAt).toLocaleDateString()}{' '}
                      {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
          {notifications.length > 0 && (
            <div className="border-t border-gray-100 px-4 py-2.5 text-center">
              <button
                onClick={() => {
                  navigate(`/${rolePrefix}/notifications`);
                  setOpen(false);
                }}
                className="text-xs font-semibold text-tea-600 hover:text-tea-700"
              >
                View all notifications →
              </button>
            </div>
          )}
          <div className="border-t border-gray-100 px-4 py-2.5 text-center">
            <button
              onClick={() => {
                navigate(`/${rolePrefix}/notifications/settings`);
                setOpen(false);
              }}
              className="text-xs font-medium text-gray-500 hover:text-gray-700"
            >
              ⚙️ Notification settings
            </button>
          </div>
        </div>
      )}

      {/* Live toast */}
      {toast && !open && (
        <div className="fixed right-6 top-6 z-[100] w-80 max-w-[calc(100vw-3rem)] animate-[fadeIn_0.2s_ease-out] rounded-xl border border-tea-200 bg-white p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <span className="text-xl">{NOTIF_ICONS[toast.type ?? 'SYSTEM'] ?? '🔔'}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-gray-900">{toast.title}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{toast.body}</p>
            </div>
            <button onClick={() => setToast(null)} className="shrink-0 text-xs text-gray-400 hover:text-gray-600">
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
