import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Swords, MailCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useJourneyI18n } from '../../i18n/journeyTranslations';
import type { Locale } from '../../i18n/translations';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

const AuthShell: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const { locale, setLocale, jt } = useJourneyI18n();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 font-sans">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-4">
        <Link to="/" className="flex items-center gap-2 text-sky-400 font-bold tracking-wider">
          <Swords className="w-5 h-5" />
          <span>{jt('brandName')}</span>
        </Link>
        <div className="flex items-center bg-slate-900 rounded-md p-0.5 border border-slate-800">
          {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setLocale(loc)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                locale === loc ? 'bg-sky-600 text-white' : 'text-slate-400'
              }`}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-8 p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
        <h1 className="text-2xl font-extrabold text-white">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>

      <div className="text-center text-xs text-slate-500 pb-4">
        <Link to="/" className="hover:text-slate-300">
          ← {jt('backToHome')}
        </Link>
      </div>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { jt } = useJourneyI18n();
  const { login, isLoading, error, clearError } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const nextPath = searchParams.get('next') || '/app';

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await login(email, password);
    if (ok) {
      navigate(nextPath, { replace: true });
    }
  };

  return (
    <AuthShell title={jt('loginTitle')} subtitle={jt('loginSubtitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">{jt('fieldEmail')}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-slate-300">{jt('fieldPassword')}</label>
            <Link to="/forgot-password" className="text-xs text-sky-400 hover:text-sky-300">
              {jt('forgotPasswordLink')}
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer transition-colors"
        >
          {isLoading ? jt('loading') : jt('submitLogin')}
        </button>

        <p className="text-center text-xs text-slate-400 pt-2">
          {jt('noAccountYet')}{' '}
          <Link
            to={`/register${searchParams.get('next') ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
            className="text-sky-400 hover:text-sky-300 font-semibold"
          >
            {jt('createAccountLink')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { locale, jt } = useJourneyI18n();
  const { register, isLoading, error, clearError } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const nextPath = searchParams.get('next');

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await register(name, email, password, locale);
    if (ok) {
      if (nextPath && nextPath.startsWith('/join/')) {
        navigate(nextPath, { replace: true });
      } else {
        navigate(`/verify-email${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ''}`, {
          replace: true,
        });
      }
    }
  };

  return (
    <AuthShell title={jt('registerTitle')} subtitle={jt('registerSubtitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">{jt('fieldName')}</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">{jt('fieldEmail')}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">{jt('fieldPassword')}</label>
          <input
            type="password"
            required
            minLength={4}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer transition-colors"
        >
          {isLoading ? jt('loading') : jt('submitRegister')}
        </button>

        <p className="text-center text-xs text-slate-400 pt-2">
          {jt('alreadyHaveAccount')}{' '}
          <Link
            to={`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
            className="text-sky-400 hover:text-sky-300 font-semibold"
          >
            {jt('signInLink')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const VerifyEmailPage: React.FC = () => {
  const { jt } = useJourneyI18n();
  const { user, verifyEmail, resendVerification } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlToken = searchParams.get('token') || '';
  const nextPath = searchParams.get('next') || '/app';
  const [manualToken, setManualToken] = useState(urlToken);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [verified, setVerified] = useState(Boolean(user?.email_verified));

  useEffect(() => {
    if (urlToken && !verified) {
      void verifyEmail(urlToken).then((res) => {
        setVerified(res.ok);
        setIsError(!res.ok);
        setStatusMsg(res.message);
      });
    }
  }, [urlToken, verified, verifyEmail]);

  const handleManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await verifyEmail(manualToken);
    setVerified(res.ok);
    setIsError(!res.ok);
    setStatusMsg(res.message);
  };

  const handleResend = async () => {
    const res = await resendVerification();
    setIsError(!res.ok);
    setStatusMsg(res.message);
  };

  return (
    <AuthShell title={verified ? jt('verifySuccessTitle') : jt('verifyTitle')}>
      {verified ? (
        <div className="space-y-5 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <p className="text-sm text-slate-300">{jt('verifySuccessDesc')}</p>
          <button
            type="button"
            onClick={() => navigate(nextPath, { replace: true })}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{jt('goToHubBtn')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-sky-950/50 border border-sky-800/60 text-xs text-sky-200">
            <MailCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <span>{jt('verifyPendingDesc')}</span>
          </div>

          {statusMsg && (
            <div
              className={`p-3 rounded-lg text-xs border ${
                isError
                  ? 'bg-rose-950/60 border-rose-700/60 text-rose-200'
                  : 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
              }`}
            >
              {statusMsg}
            </div>
          )}

          <form onSubmit={handleManualVerify} className="space-y-3">
            <label className="block text-xs text-slate-400">{jt('verifyManualTokenLabel')}</label>
            <input
              type="text"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="UUID token..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm cursor-pointer"
            >
              {jt('verifyButton')}
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 text-xs">
            <button
              type="button"
              onClick={handleResend}
              className="text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              {jt('resendVerificationBtn')}
            </button>
            <Link to="/app" className="text-slate-400 hover:text-slate-200">
              {jt('goToHubBtn')} →
            </Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { jt } = useJourneyI18n();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(data.message || 'OK');
  };

  return (
    <AuthShell title={jt('forgotTitle')} subtitle={jt('forgotDesc')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-emerald-200 text-xs">
            {message}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">{jt('fieldEmail')}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm cursor-pointer"
        >
          {jt('forgotSubmit')}
        </button>
      </form>
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { jt } = useJourneyI18n();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, new_password: newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    setIsError(!res.ok);
    setMessage(data.message || '');
    if (res.ok) {
      setTimeout(() => navigate('/login', { replace: true }), 1200);
    }
  };

  return (
    <AuthShell title={jt('resetTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <div
            className={`p-3 rounded-lg text-xs border ${
              isError
                ? 'bg-rose-950/60 border-rose-700/60 text-rose-200'
                : 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
            }`}
          >
            {message}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Token</label>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">{jt('fieldNewPassword')}</label>
          <input
            type="password"
            required
            minLength={4}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm cursor-pointer"
        >
          {jt('resetSubmit')}
        </button>
      </form>
    </AuthShell>
  );
};
