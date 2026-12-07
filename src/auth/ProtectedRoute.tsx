import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@/shared/types/unified';
import { useAuth } from './AuthContext';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRole,
  children,
}) => {
  const { session, authLoading, switchRole } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (session && session.role !== allowedRole) {
      void switchRole(allowedRole);
    }
  }, [allowedRole, session, switchRole]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--color-text-brand)]" />
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          Checking your session…
        </p>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
