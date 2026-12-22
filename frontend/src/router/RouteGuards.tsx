import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/useAuthStore';

/**
 * Garante que o destino pós-autenticação seja sempre uma rota interna relativa
 * (bloqueia Open Redirects como //evil.com ou https://evil.com).
 */
export function sanitizeNextPath(rawNext: string | null | undefined, fallback = '/app'): string {
  if (!rawNext) return fallback;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  return trimmed;
}

export const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isInitialized } = useAuthStore();
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Loading...
      </div>
    );
  }
  if (user) {
    const params = new URLSearchParams(location.search);
    const rawNext = params.get('next');
    const safeNext = sanitizeNextPath(rawNext, '/app');

    // Após cadastro com e-mail pendente, preserva redirecionamento para /verify-email
    // (exceto convites diretos de sala /join/)
    if (location.pathname === '/register' && !user.email_verified) {
      if (safeNext.startsWith('/join/')) {
        return <Navigate to={safeNext} replace />;
      }
      const nextQuery = rawNext ? `?next=${encodeURIComponent(safeNext)}` : '';
      return <Navigate to={`/verify-email${nextQuery}`} replace />;
    }

    return <Navigate to={safeNext} replace />;
  }
  return <>{children}</>;
};

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isInitialized } = useAuthStore();
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Loading...
      </div>
    );
  }
  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isInitialized } = useAuthStore();
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Loading...
      </div>
    );
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/app" replace />;
  }
  return <>{children}</>;
};
