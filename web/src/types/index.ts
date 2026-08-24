export type Role = 'FARMER' | 'BUYER' | 'PLUCKER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: string | null;
  read: boolean;
  createdAt: string;
}

export interface Payment {
  id: string;
  direction: 'INCOMING' | 'OUTGOING';
  amount: string;
  currency: string;
  method: string;
  providerReference: string;
  purpose: string | null;
  status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  failureReason: string | null;
  initiatedAt: string;
  completedAt: string | null;
}
