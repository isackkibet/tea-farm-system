import { api } from '../api/client';
import type { AuthResponse, User } from '../types';

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'FARMER' | 'BUYER' | 'PLUCKER' | 'MANAGER';
}

export const authService = {
  register: (payload: RegisterPayload) =>
    api<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  login: (email: string, password: string) =>
    api<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  me: () => api<{ user: User }>('/users/me'),
};
