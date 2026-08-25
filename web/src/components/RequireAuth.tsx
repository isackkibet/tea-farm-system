import { Navigate, useLocation } from 'react-router';
import type { ReactNode } from 'react';
import { useAuth } from '../context/auth-context';
import type { Role } from '../types';

export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

export function dashboardPathForRole(role: Role): string {
  switch (role) {
    case 'FARMER':
      return '/farmer';
    case 'BUYER':
      return '/buyer';
    case 'PLUCKER':
      return '/plucker';
    case 'ADMIN':
      return '/admin';
    case 'MANAGER':
      return '/manager';
  }
}
