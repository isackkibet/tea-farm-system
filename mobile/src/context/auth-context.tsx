import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import { authService } from '../api/auth';
import { getStoredUser, setStoredUser, clearToken, clearStoredUser } from '../api/token-storage';
import { AUTH_BYPASS } from '../config/env';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: { name?: string; phone?: string }) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getStoredUser<User>();
        if (stored) {
          setUser(stored);
          try {
            const { user: fresh } = await authService.me();
            setUser(fresh);
          } catch {
            // token may be expired; keep cached user until a call fails
          }
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    if (!AUTH_BYPASS) {
      const data = await authService.login(email, password);
      setUser(data.user);
      return;
    }
    const localPart = (email.split('@')[0] || 'Test').replace(/[^a-zA-Z]/g, '');
    setUser({
      id: 'test-user',
      name: localPart.replace(/^./, (c) => c.toUpperCase()) || 'Test',
      email: email || 'test@tealink.co.ke',
      phone: '0700000000',
      role: 'BUYER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    });
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    await clearToken();
    await clearStoredUser();
    setUser(null);
  }, []);

  const updateUser = useCallback(async (updates: { name?: string; phone?: string }) => {
    const { user: fresh } = await authService.updateMe(updates);
    setUser(fresh);
    await setStoredUser(fresh);
    return fresh;
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, isAuthenticated: !!user, login, logout, updateUser }),
    [user, isLoading, login, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
