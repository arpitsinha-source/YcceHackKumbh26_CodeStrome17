import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { AppRole } from '@/types/database';
import { AlertBanner } from '@/components/ui/Primitives';

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles?: AppRole[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="glass-panel flex items-center gap-3 px-6 py-4 text-sm text-slate-600">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-ycce-royal border-t-transparent" />
          Verifying CampusFlow session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <AlertBanner tone="danger" title="Access Denied — Role Permission Required">
          Your current role (<strong>{user.role.replace('_', ' ')}</strong>) is not authorized to open this module.
          Server-side Row Level Security also enforces these permissions on every database query.
        </AlertBanner>
      </div>
    );
  }

  return <>{children}</>;
}
