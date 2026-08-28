import { api } from './client';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type?: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  quietStartHour: number | null;
  quietEndHour: number | null;
}

export const notificationsService = {
  async list(): Promise<{ notifications: AppNotification[]; unreadCount: number }> {
    return api<{ notifications: AppNotification[]; unreadCount: number }>('/notifications');
  },

  async markRead(id: string): Promise<void> {
    await api(`/notifications/${id}/read`, { method: 'PATCH', body: {} });
  },

  async markAllRead(): Promise<void> {
    await api('/notifications/mark-all-read', { method: 'PATCH', body: {} });
  },

  async remove(id: string): Promise<void> {
    await api(`/notifications/${id}`, { method: 'DELETE' });
  },

  async getPreferences(): Promise<NotificationPreferences> {
    const { prefs } = await api<{ prefs: NotificationPreferences }>('/notifications/preferences');
    return prefs;
  },

  async updatePreferences(data: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    const { prefs } = await api<{ prefs: NotificationPreferences }>('/notifications/preferences', {
      method: 'PUT',
      body: data,
    });
    return prefs;
  },
};
