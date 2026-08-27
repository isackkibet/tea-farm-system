import { api } from './client';
import type { AuthResponse, User } from '../types';
import { clearToken, setToken, setStoredUser } from './token-storage';

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const data = await api<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    await setToken(data.token);
    await setStoredUser(data.user);
    return data;
  },

  me: () => api<{ user: User }>('/users/me'),

  logout: async (): Promise<void> => {
    await clearToken();
  },
};
