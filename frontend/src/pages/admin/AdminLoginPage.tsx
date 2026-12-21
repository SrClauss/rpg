import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useAuthStore, type AuthUser } from '../../stores/useAuthStore';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

const TOKEN_STORAGE_KEY = 'rpg_auth_token';

interface AdminLoginResponse {
  status?: string;
  token?: string;
  user?: AuthUser;
  message?: string;
}

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentUser = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get('reason') === 'expired'
      ? 'Sua sessão administrativa expirou ou foi invalidada. Faça login novamente.'
      : null,
  );

  useEffect(() => {
    if (isInitialized && currentUser?.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [isInitialized, currentUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/api/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data: AdminLoginResponse = await res.json().catch(() => ({}));

      if (!res.ok || !data.token || !data.user) {
        if (res.status === 403) {
          setError(data.message || 'Acesso restrito a administradores autorizados.');
        } else if (res.status === 401) {
          setError(data.message || 'Credenciais administrativas inválidas.');
        } else {
          setError(data.message || `Falha na autenticação (HTTP ${res.status}).`);
        }
        setIsSubmitting(false);
        return;
      }

      if (data.user.role !== 'admin') {
        setError('Esta conta não possui privilégios de administrador.');
        setIsSubmitting(false);
        return;
      }

      try {
        window.localStorage?.setItem(TOKEN_STORAGE_KEY, data.token);
      } catch {
        // ignore storage restrictions
      }

      useAuthStore.setState({
        user: data.user,
        token: data.token,
        isInitialized: true,
        isLoading: false,
        error: null,
      });

      navigate('/admin', { replace: true });
    } catch {
      setError('Erro de conexão com o servidor administrativo.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 font-sans">
      <header className="max-w-md w-full mx-auto pt-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-amber-400 font-bold tracking-wider text-sm">
          <ShieldCheck className="w-5 h-5" />
          <span>ADMIN COMMAND CENTER</span>
        </div>
        <Link
          to="/login"
          className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
        >
          Login de Jogador
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-8 p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold uppercase tracking-wider mb-4">
          <Lock className="w-3 h-3" />
          Acesso Restrito SaaS
        </div>

        <h1 className="text-2xl font-extrabold text-white">Painel Administrativo</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Autentique-se com uma conta administrativa para acessar métricas financeiras, gestão de usuários, campanhas e curadoria.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate={false}>
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              E-mail Administrativo
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rpg.local"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
              Senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Autenticando...</span>
              </>
            ) : (
              <>
                <span>Entrar no Painel</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </main>

      <footer className="text-center text-xs text-slate-500 pb-4">
        <Link to="/" className="hover:text-slate-300 transition-colors">
          ← Voltar para a página inicial
        </Link>
      </footer>
    </div>
  );
};

export default AdminLoginPage;
