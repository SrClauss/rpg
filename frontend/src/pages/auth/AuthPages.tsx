import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Swords, MailCheck, ArrowRight, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { firebaseAuth } from '../../lib/firebase';
import { useAuthStore } from '../../stores/useAuthStore';
import { useJourneyI18n } from '../../i18n/journeyTranslations';
import type { Locale } from '../../i18n/translations';
import { sanitizeNextPath } from '../../router/RouteGuards';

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
  const { locale, jt } = useJourneyI18n();
  const {
    login,
    loginWithGoogle,
    completeGoogleWithInvite,
    cancelPendingGoogle,
    pendingGoogleEmail,
    isLoading,
    error,
    clearError,
  } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleInviteCode, setGoogleInviteCode] = useState(() =>
    (searchParams.get('invite') || '').toUpperCase(),
  );
  const rawNext = searchParams.get('next');
  const nextPath = sanitizeNextPath(rawNext, '/app');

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

  const handleGoogleLogin = async () => {
    const res = await loginWithGoogle(googleInviteCode || undefined);
    if (res.ok) {
      navigate(nextPath, { replace: true });
    }
  };

  const handleCompleteGoogleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await completeGoogleWithInvite(googleInviteCode);
    if (ok) {
      navigate(nextPath, { replace: true });
    }
  };

  const orLabel = locale === 'en' ? 'or' : locale === 'es' ? 'o' : 'ou';
  const googleLabel =
    locale === 'en'
      ? 'Continue with Google'
      : locale === 'es'
        ? 'Continuar con Google'
        : 'Entrar com Google';
  const invitePromptTitle =
    locale === 'en'
      ? 'First access with Google — enter your invite code'
      : locale === 'es'
        ? 'Primer acceso con Google — ingresa tu código de invitación'
        : 'Primeiro acesso com Google — informe seu código de convite';
  const confirmInviteLabel =
    locale === 'en'
      ? 'Confirm invite and sign in'
      : locale === 'es'
        ? 'Confirmar invitación y entrar'
        : 'Confirmar convite e entrar';
  const cancelLabel = locale === 'en' ? 'Cancel' : locale === 'es' ? 'Cancelar' : 'Cancelar';

  return (
    <AuthShell title={jt('loginTitle')} subtitle={jt('loginSubtitle')}>
      {pendingGoogleEmail ? (
        <form onSubmit={handleCompleteGoogleInvite} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-sky-950/50 border border-sky-800/60 text-xs text-sky-200 space-y-1">
            <p className="font-semibold text-white">{invitePromptTitle}</p>
            <p className="text-sky-300/90 font-mono">{pendingGoogleEmail}</p>
          </div>

          <div>
            <label htmlFor="login-google-invite" className="block text-xs font-medium text-slate-300 mb-1">
              Código de Convite *
            </label>
            <input
              id="login-google-invite"
              type="text"
              required
              autoFocus
              autoComplete="off"
              placeholder="LOREIA-XXXX-XXXX"
              value={googleInviteCode}
              onChange={(e) => setGoogleInviteCode(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !googleInviteCode.trim()}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer transition-colors"
          >
            {isLoading ? jt('loading') : confirmInviteLabel}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void cancelPendingGoogle()}
            className="w-full py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1">
              {jt('fieldEmail')}
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="text-xs font-medium text-slate-300">
                {jt('fieldPassword')}
              </label>
              <Link to="/forgot-password" className="text-xs text-sky-400 hover:text-sky-300">
                {jt('forgotPasswordLink')}
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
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

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-800" />
            <span className="shrink-0 mx-3 text-[11px] text-slate-500 uppercase">{orLabel}</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={handleGoogleLogin}
            className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-slate-100 font-semibold text-sm cursor-pointer transition-colors flex items-center justify-center gap-2"
          >
            <span>{googleLabel}</span>
          </button>

          <p className="text-center text-xs text-slate-400 pt-2">
            {jt('noAccountYet')}{' '}
            <Link
              to={`/register${rawNext ? `?next=${encodeURIComponent(nextPath)}` : ''}`}
              className="text-sky-400 hover:text-sky-300 font-semibold"
            >
              {jt('createAccountLink')}
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { locale, jt } = useJourneyI18n();
  const { register, loginWithGoogle, isLoading, error, clearError } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(() => (searchParams.get('invite') || '').toUpperCase());
  const [localInviteHint, setLocalInviteHint] = useState<string | null>(null);
  const inviteInputRef = useRef<HTMLInputElement | null>(null);
  const rawNext = searchParams.get('next');
  const safeNext = rawNext ? sanitizeNextPath(rawNext, '/app') : null;

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalInviteHint(null);
    const ok = await register(name, email, password, locale, inviteCode);
    if (ok) {
      if (safeNext && safeNext.startsWith('/join/')) {
        navigate(safeNext, { replace: true });
      } else {
        navigate(`/verify-email${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ''}`, {
          replace: true,
        });
      }
    }
  };

  const handleGoogleRegister = async () => {
    if (!inviteCode.trim()) {
      setLocalInviteHint(
        locale === 'en'
          ? 'Enter your invite code above first to continue with Google.'
          : locale === 'es'
            ? 'Ingresa tu código de invitación arriba primero para continuar con Google.'
            : 'Digite seu código de convite acima primeiro para entrar com Google.',
      );
      inviteInputRef.current?.focus();
      return;
    }
    setLocalInviteHint(null);
    const res = await loginWithGoogle(inviteCode);
    if (res.ok) {
      navigate(safeNext || '/app', { replace: true });
    }
  };

  const inviteLabel =
    locale === 'en' ? 'Invite Code *' : locale === 'es' ? 'Código de Invitación *' : 'Código de Convite *';
  const orEmailLabel =
    locale === 'en'
      ? 'or sign up with email'
      : locale === 'es'
        ? 'o regístrate con correo'
        : 'ou cadastre-se com e-mail';
  const googleRegLabel =
    locale === 'en'
      ? 'Continue with Google (instant verification)'
      : locale === 'es'
        ? 'Continuar con Google (verificación inmediata)'
        : 'Continuar com Google (verificação imediata)';

  return (
    <AuthShell title={jt('registerTitle')} subtitle={jt('registerSubtitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {(error || localInviteHint) && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error || localInviteHint}</span>
          </div>
        )}

        <div>
          <label htmlFor="register-invite" className="block text-xs font-medium text-slate-300 mb-1">
            {inviteLabel}
          </label>
          <input
            ref={inviteInputRef}
            id="register-invite"
            type="text"
            required
            autoComplete="off"
            placeholder="LOREIA-XXXX-XXXX"
            value={inviteCode}
            onChange={(e) => {
              setInviteCode(e.target.value.toUpperCase());
              if (localInviteHint) setLocalInviteHint(null);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={handleGoogleRegister}
          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer transition-colors"
        >
          {isLoading ? jt('loading') : googleRegLabel}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-800" />
          <span className="shrink-0 mx-3 text-[11px] text-slate-500 uppercase">{orEmailLabel}</span>
          <div className="flex-grow border-t border-slate-800" />
        </div>

        <div>
          <label htmlFor="register-name" className="block text-xs font-medium text-slate-300 mb-1">
            {jt('fieldName')}
          </label>
          <input
            id="register-name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="block text-xs font-medium text-slate-300 mb-1">
            {jt('fieldEmail')}
          </label>
          <input
            id="register-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label htmlFor="register-password" className="block text-xs font-medium text-slate-300 mb-1">
            {jt('fieldPassword')}
          </label>
          <input
            id="register-password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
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
            to={`/login${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ''}`}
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
  const { locale, jt } = useJourneyI18n();
  const { user, verificationWarning, refreshFirebaseVerification, resendVerification } = useAuthStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const nextPath = sanitizeNextPath(searchParams.get('next'), '/app');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [verified, setVerified] = useState(Boolean(user?.email_verified));
  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const autoCheckedRef = useRef(false);

  useEffect(() => {
    if (user?.email_verified) {
      setVerified(true);
    }
  }, [user?.email_verified]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // Ao abrir /verify-email (inclusive ao voltar do link do Firebase), sincroniza automaticamente
  useEffect(() => {
    if (verified || autoCheckedRef.current) return;
    autoCheckedRef.current = true;
    void refreshFirebaseVerification().then((res) => {
      if (res.verified) {
        setVerified(true);
        setIsError(false);
        setStatusMsg(res.message);
      }
    });
  }, [verified, refreshFirebaseVerification]);

  const handleCheckVerification = async () => {
    if (isChecking) return;
    setIsChecking(true);
    const res = await refreshFirebaseVerification();
    setIsChecking(false);
    setVerified(res.verified);
    setIsError(!res.ok || !res.verified);
    setStatusMsg(res.message);
  };

  const handleResend = async () => {
    if (isResending || resendCooldown > 0) return;
    setIsResending(true);
    const res = await resendVerification();
    setIsResending(false);
    setIsError(!res.ok);
    setStatusMsg(res.message);
    if (res.ok || res.rateLimited) {
      setResendCooldown(60);
    }
  };

  const checkBtnLabel =
    locale === 'en'
      ? 'I already confirmed my email'
      : locale === 'es'
        ? 'Ya confirmé mi correo'
        : 'Já confirmei meu e-mail';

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

          {verificationWarning && !statusMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg text-xs border bg-amber-950/60 border-amber-700/60 text-amber-200"
            >
              {verificationWarning}
            </div>
          )}

          {statusMsg && (
            <div
              role={isError ? 'alert' : 'status'}
              className={`p-3 rounded-lg text-xs border ${
                isError
                  ? 'bg-rose-950/60 border-rose-700/60 text-rose-200'
                  : 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
              }`}
            >
              {statusMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleCheckVerification}
            disabled={isChecking}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? jt('loading') : checkBtnLabel}</span>
          </button>

          <div className="flex items-center justify-between pt-2 text-xs">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || resendCooldown > 0}
              className="text-sky-400 hover:text-sky-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isResending
                ? jt('loading')
                : resendCooldown > 0
                  ? `${jt('resendVerificationBtn')} (${resendCooldown}s)`
                  : jt('resendVerificationBtn')}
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
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setMessage(null);
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      setIsError(false);
      setMessage('Se o e-mail existir, enviamos um link de redefinição de senha pelo Firebase. Verifique sua caixa de entrada e o Spam.');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        // Evita enumeração de contas
        setIsError(false);
        setMessage('Se o e-mail existir, enviamos um link de redefinição de senha pelo Firebase.');
      } else {
        setIsError(true);
        setMessage(err instanceof Error ? err.message : 'Erro ao enviar e-mail de redefinição.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title={jt('forgotTitle')} subtitle={jt('forgotDesc')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <div
            role={isError ? 'alert' : 'status'}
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
          <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-300 mb-1">
            {jt('fieldEmail')}
          </label>
          <input
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
        >
          {isSubmitting ? jt('loading') : jt('forgotSubmit')}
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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim(), new_password: newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      setIsError(!res.ok);
      setMessage(data.message || (res.ok ? 'Senha redefinida.' : 'Erro ao redefinir senha.'));
      if (res.ok) {
        setTimeout(() => navigate('/login', { replace: true }), 1200);
      }
    } catch {
      setIsError(true);
      setMessage('Erro de conexão com o servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title={jt('resetTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <div
            role={isError ? 'alert' : 'status'}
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
          <label htmlFor="reset-token" className="block text-xs font-medium text-slate-300 mb-1">
            Token
          </label>
          <input
            id="reset-token"
            type="text"
            required
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
          />
        </div>
        <div>
          <label htmlFor="reset-new-password" className="block text-xs font-medium text-slate-300 mb-1">
            {jt('fieldNewPassword')}
          </label>
          <input
            id="reset-new-password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
        >
          {isSubmitting ? jt('loading') : jt('resetSubmit')}
        </button>
      </form>
    </AuthShell>
  );
};
