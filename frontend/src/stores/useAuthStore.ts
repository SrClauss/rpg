import { create } from 'zustand';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as firebaseUpdateProfile,
} from 'firebase/auth';
import { firebaseAuth, googleProvider } from '../lib/firebase';
import { useI18nStore } from './useI18nStore';
import { useBillingStore } from './useBillingStore';
import type { Locale } from '../i18n/translations';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'host' | 'player' | string;
  plan: 'free' | 'host_pro' | string;
  email_verified: boolean;
  preferred_locale: Locale | string;
  created_at: string;
}

const TOKEN_STORAGE_KEY = 'rpg_auth_token';
const ONBOARDING_STORAGE_KEY = 'rpg_onboarding_seen';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

function readStoredToken(): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Credenciais inválidas.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta cadastrada com este e-mail.';
    case 'auth/weak-password':
      return 'A senha deve possuir pelo menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Endereço de e-mail inválido.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Login com Google cancelado.';
    case 'auth/popup-blocked':
      return 'Pop-up bloqueado pelo navegador. Permita pop-ups e tente novamente.';
    case 'auth/network-request-failed':
      return 'Erro de conexão com o Firebase. Verifique sua internet.';
    default:
      return err instanceof Error ? err.message : 'Erro na autenticação.';
  }
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  verificationWarning: string | null;
  pendingGoogleEmail: string | null;
  hasSeenOnboarding: boolean;

  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  loginWithGoogle: (inviteCode?: string) => Promise<{ ok: boolean; inviteRequired?: boolean }>;
  completeGoogleWithInvite: (inviteCode: string) => Promise<boolean>;
  cancelPendingGoogle: () => Promise<void>;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; status?: number; message?: string }>;
  register: (name: string, email: string, password: string, locale: Locale, inviteCode?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  verifyEmail: (verificationToken: string) => Promise<{ ok: boolean; message: string }>;
  refreshFirebaseVerification: () => Promise<{ ok: boolean; verified: boolean; message: string }>;
  resendVerification: () => Promise<{ ok: boolean; message: string; rateLimited?: boolean }>;
  updateProfile: (payload: { name?: string; preferred_locale?: Locale }) => Promise<boolean>;
  markOnboardingSeen: () => void;
  clearError: () => void;
  clearVerificationWarning: () => void;
}

async function exchangeFirebaseIdToken(
  idToken: string,
  opts?: { name?: string; locale?: Locale; inviteCode?: string },
): Promise<{
  ok: boolean;
  token?: string;
  user?: AuthUser;
  message?: string;
  inviteRequired?: boolean;
}> {
  const res = await fetch(`${API_BASE}/api/auth/firebase`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id_token: idToken,
      name: opts?.name?.trim() || undefined,
      preferred_locale: opts?.locale || undefined,
      invite_code: opts?.inviteCode?.trim().toUpperCase() || undefined,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token || !data.user) {
    return {
      ok: false,
      message: data.message || 'Falha ao sincronizar sessão com o servidor.',
      inviteRequired: Boolean(data.invite_required),
    };
  }
  return {
    ok: true,
    token: data.token,
    user: data.user,
    message: data.message,
  };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: readStoredToken(),
  isInitialized: false,
  isLoading: false,
  error: null,
  verificationWarning: null,
  pendingGoogleEmail: null,
  hasSeenOnboarding:
    typeof window !== 'undefined' &&
    window.localStorage?.getItem(ONBOARDING_STORAGE_KEY) === '1',

  bootstrap: async () => {
    const token = readStoredToken();
    if (!token) {
      // Se não há token backend mas há sessão Firebase ativa (ex: retorno de link), sincroniza
      try {
        await firebaseAuth.authStateReady();
        const fbUser = firebaseAuth.currentUser;
        if (fbUser) {
          const idToken = await fbUser.getIdToken();
          const synced = await exchangeFirebaseIdToken(idToken);
          if (synced.ok && synced.token && synced.user) {
            writeStoredToken(synced.token);
            if (
              synced.user.preferred_locale === 'pt' ||
              synced.user.preferred_locale === 'en' ||
              synced.user.preferred_locale === 'es'
            ) {
              useI18nStore.getState().setLocale(synced.user.preferred_locale);
            }
            void useBillingStore.getState().fetchBalance(synced.user.id);
            set({ user: synced.user, token: synced.token, isInitialized: true, isLoading: false });
            return;
          }
        }
      } catch {
        // segue deslogado
      }
      set({ user: null, token: null, isInitialized: true });
      return;
    }

    set({ isLoading: true });
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          // Tenta renovar via Firebase Auth se ainda houver usuário logado lá
          try {
            await firebaseAuth.authStateReady();
            const fbUser = firebaseAuth.currentUser;
            if (fbUser) {
              const idToken = await fbUser.getIdToken(true);
              const synced = await exchangeFirebaseIdToken(idToken);
              if (synced.ok && synced.token && synced.user) {
                writeStoredToken(synced.token);
                void useBillingStore.getState().fetchBalance(synced.user.id);
                set({ user: synced.user, token: synced.token, isInitialized: true, isLoading: false });
                return;
              }
            }
          } catch {
            // fallback limpa token
          }
          writeStoredToken(null);
          set({ user: null, token: null, isInitialized: true, isLoading: false });
        } else {
          set({ isInitialized: true, isLoading: false });
        }
        return;
      }
      const data = await res.json();
      const user: AuthUser | null = data.user ?? null;
      if (user) {
        if (user.preferred_locale === 'pt' || user.preferred_locale === 'en' || user.preferred_locale === 'es') {
          useI18nStore.getState().setLocale(user.preferred_locale);
        }
        void useBillingStore.getState().fetchBalance(user.id);
      }
      set({ user, token, isInitialized: true, isLoading: false });
    } catch {
      set({ user: null, isInitialized: true, isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      const idToken = await cred.user.getIdToken(true);
      const synced = await exchangeFirebaseIdToken(idToken);
      if (!synced.ok || !synced.token || !synced.user) {
        set({ isLoading: false, error: synced.message || 'Falha ao entrar.' });
        return false;
      }
      writeStoredToken(synced.token);
      if (
        synced.user.preferred_locale === 'pt' ||
        synced.user.preferred_locale === 'en' ||
        synced.user.preferred_locale === 'es'
      ) {
        useI18nStore.getState().setLocale(synced.user.preferred_locale);
      }
      set({
        user: synced.user,
        token: synced.token,
        isLoading: false,
        isInitialized: true,
        error: null,
        verificationWarning: null,
      });
      void useBillingStore.getState().fetchBalance(synced.user.id);
      return true;
    } catch (err) {
      set({ isLoading: false, error: mapFirebaseAuthError(err) });
      return false;
    }
  },

  loginWithGoogle: async (inviteCode?: string) => {
    set({ isLoading: true, error: null });
    try {
      const cred = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await cred.user.getIdToken(true);
      const synced = await exchangeFirebaseIdToken(idToken, {
        name: cred.user.displayName || undefined,
        inviteCode,
      });
      if (!synced.ok || !synced.token || !synced.user) {
        if (synced.inviteRequired) {
          // Mantém o usuário Google autenticado no Firebase para concluir o cadastro
          // assim que ele digitar o código de convite (sem precisar abrir o popup de novo)
          set({
            isLoading: false,
            pendingGoogleEmail: cred.user.email || 'Google',
            error: null,
          });
          return { ok: false, inviteRequired: true };
        }
        await signOut(firebaseAuth).catch(() => {});
        set({
          isLoading: false,
          pendingGoogleEmail: null,
          error: synced.message || 'Falha ao entrar com Google.',
        });
        return { ok: false, inviteRequired: false };
      }
      writeStoredToken(synced.token);
      if (
        synced.user.preferred_locale === 'pt' ||
        synced.user.preferred_locale === 'en' ||
        synced.user.preferred_locale === 'es'
      ) {
        useI18nStore.getState().setLocale(synced.user.preferred_locale);
      }
      set({
        user: synced.user,
        token: synced.token,
        isLoading: false,
        isInitialized: true,
        error: null,
        verificationWarning: null,
        pendingGoogleEmail: null,
      });
      void useBillingStore.getState().fetchBalance(synced.user.id);
      return { ok: true };
    } catch (err) {
      set({ isLoading: false, error: mapFirebaseAuthError(err) });
      return { ok: false };
    }
  },

  completeGoogleWithInvite: async (inviteCode: string) => {
    const normalized = inviteCode.trim().toUpperCase();
    if (!normalized) {
      set({ error: 'Informe um código de convite válido.' });
      return false;
    }
    set({ isLoading: true, error: null });
    try {
      await firebaseAuth.authStateReady();
      let fbUser = firebaseAuth.currentUser;
      if (!fbUser) {
        const cred = await signInWithPopup(firebaseAuth, googleProvider);
        fbUser = cred.user;
      }
      const idToken = await fbUser.getIdToken(true);
      const synced = await exchangeFirebaseIdToken(idToken, {
        name: fbUser.displayName || undefined,
        locale: useI18nStore.getState().locale,
        inviteCode: normalized,
      });
      if (!synced.ok || !synced.token || !synced.user) {
        set({
          isLoading: false,
          error: synced.message || 'Código de convite inválido.',
        });
        return false;
      }
      writeStoredToken(synced.token);
      if (
        synced.user.preferred_locale === 'pt' ||
        synced.user.preferred_locale === 'en' ||
        synced.user.preferred_locale === 'es'
      ) {
        useI18nStore.getState().setLocale(synced.user.preferred_locale);
      }
      set({
        user: synced.user,
        token: synced.token,
        isLoading: false,
        isInitialized: true,
        error: null,
        verificationWarning: null,
        pendingGoogleEmail: null,
      });
      void useBillingStore.getState().fetchBalance(synced.user.id);
      return true;
    } catch (err) {
      set({ isLoading: false, error: mapFirebaseAuthError(err) });
      return false;
    }
  },

  cancelPendingGoogle: async () => {
    await signOut(firebaseAuth).catch(() => {});
    set({ pendingGoogleEmail: null, error: null });
  },

  loginAdmin: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/api/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token || !data.user) {
        const message =
          data.message ||
          (res.status === 403
            ? 'Acesso restrito a administradores autorizados.'
            : res.status === 401
              ? 'Credenciais administrativas inválidas.'
              : `Falha na autenticação (HTTP ${res.status}).`);
        set({ isLoading: false, error: message });
        return { ok: false, status: res.status, message };
      }
      const user: AuthUser = data.user;
      if (user.role !== 'admin') {
        const message = 'Esta conta não possui privilégios de administrador.';
        set({ isLoading: false, error: message });
        return { ok: false, status: 403, message };
      }
      writeStoredToken(data.token);
      if (user.preferred_locale === 'pt' || user.preferred_locale === 'en' || user.preferred_locale === 'es') {
        useI18nStore.getState().setLocale(user.preferred_locale);
      }
      set({
        user,
        token: data.token,
        isLoading: false,
        isInitialized: true,
        error: null,
        verificationWarning: null,
      });
      void useBillingStore.getState().fetchBalance(user.id);
      return { ok: true };
    } catch {
      const message = 'Erro de conexão com o servidor administrativo.';
      set({ isLoading: false, error: message });
      return { ok: false, message };
    }
  },

  register: async (name: string, email: string, password: string, locale: Locale, inviteCode?: string) => {
    set({ isLoading: true, error: null, verificationWarning: null });
    const normalizedInvite = inviteCode?.trim().toUpperCase() || '';

    // 1. Pré-valida o código de convite no backend antes de criar conta no Firebase
    try {
      const invRes = await fetch(`${API_BASE}/api/auth/invite/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: normalizedInvite }),
      });
      const invData = await invRes.json().catch(() => ({}));
      if (!invRes.ok) {
        set({ isLoading: false, error: invData.message || 'Código de convite inválido.' });
        return false;
      }
    } catch {
      set({ isLoading: false, error: 'Erro de conexão com o servidor ao validar convite.' });
      return false;
    }

    // 2. Cria usuário no Firebase Auth e envia e-mail de verificação direto pelo Firebase
    let createdUser: import('firebase/auth').User | null = null;
    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      createdUser = cred.user;
      if (name.trim()) {
        await firebaseUpdateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
      }

      let emailWarning: string | null = null;
      try {
        await sendEmailVerification(cred.user);
      } catch (mailErr) {
        emailWarning = `Não foi possível enviar o e-mail de verificação agora (${mapFirebaseAuthError(mailErr)}). Use o botão de reenvio abaixo.`;
      }

      // 3. Sincroniza sessão + consome convite no backend Rust
      const idToken = await cred.user.getIdToken(true);
      const synced = await exchangeFirebaseIdToken(idToken, {
        name: name.trim(),
        locale,
        inviteCode: normalizedInvite,
      });

      if (!synced.ok || !synced.token || !synced.user) {
        // Evita conta órfã no Firebase se o backend recusou o cadastro
        await createdUser.delete().catch(() => {});
        set({ isLoading: false, error: synced.message || 'Erro ao criar conta.' });
        return false;
      }

      writeStoredToken(synced.token);
      set({
        user: synced.user,
        token: synced.token,
        isLoading: false,
        isInitialized: true,
        error: null,
        verificationWarning: emailWarning,
      });
      void useBillingStore.getState().fetchBalance(synced.user.id);
      return true;
    } catch (err) {
      if (createdUser) {
        await createdUser.delete().catch(() => {});
      }
      set({ isLoading: false, error: mapFirebaseAuthError(err) });
      return false;
    }
  },

  logout: async () => {
    const token = get().token;
    if (token) {
      try {
        await fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
    await signOut(firebaseAuth).catch(() => {});
    writeStoredToken(null);
    set({ user: null, token: null, error: null, verificationWarning: null });
  },

  verifyEmail: async (verificationToken: string) => {
    const trimmed = verificationToken.trim();
    if (!trimmed) {
      return { ok: false, message: 'Token de verificação inválido.' };
    }
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, message: data.message || 'Token inválido.' };
      }
      if (data.user) {
        set({ user: data.user, verificationWarning: null });
        void useBillingStore.getState().fetchBalance(data.user.id);
      }
      return { ok: true, message: data.message || 'E-mail verificado!' };
    } catch {
      return { ok: false, message: 'Erro de conexão com o servidor.' };
    }
  },

  refreshFirebaseVerification: async () => {
    try {
      await firebaseAuth.authStateReady();
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser) {
        return {
          ok: false,
          verified: Boolean(get().user?.email_verified),
          message: 'Faça login novamente para sincronizar a verificação do seu e-mail.',
        };
      }
      await currentUser.reload();
      const idToken = await currentUser.getIdToken(true);
      const synced = await exchangeFirebaseIdToken(idToken);
      if (!synced.ok || !synced.token || !synced.user) {
        return {
          ok: false,
          verified: false,
          message: synced.message || 'Erro ao sincronizar verificação.',
        };
      }
      writeStoredToken(synced.token);
      set({
        user: synced.user,
        token: synced.token,
        verificationWarning: synced.user.email_verified ? null : get().verificationWarning,
      });
      void useBillingStore.getState().fetchBalance(synced.user.id);
      return {
        ok: true,
        verified: Boolean(synced.user.email_verified),
        message: synced.user.email_verified
          ? 'E-mail verificado com sucesso! Seus 25 Mission Tokens foram liberados.'
          : 'Seu e-mail ainda consta como não verificado no Firebase. Clique no link recebido na sua caixa de entrada ou Spam.',
      };
    } catch (err) {
      return {
        ok: false,
        verified: false,
        message: mapFirebaseAuthError(err),
      };
    }
  },

  resendVerification: async () => {
    try {
      await firebaseAuth.authStateReady();
      const currentUser = firebaseAuth.currentUser;
      if (!currentUser) {
        return {
          ok: false,
          message: 'Sessão do Firebase não encontrada. Faça login novamente para reenviar o e-mail.',
        };
      }
      await currentUser.reload();
      if (currentUser.emailVerified) {
        const synced = await get().refreshFirebaseVerification();
        return { ok: synced.ok, message: synced.message };
      }
      await sendEmailVerification(currentUser);
      set({ verificationWarning: null });
      return {
        ok: true,
        message: 'E-mail de verificação reenviado pelo Firebase! Verifique sua caixa de entrada e a pasta de Spam.',
      };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      return {
        ok: false,
        message: mapFirebaseAuthError(err),
        rateLimited: code === 'auth/too-many-requests',
      };
    }
  },

  updateProfile: async (payload) => {
    const token = get().token;
    if (!token) return false;
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return false;
      if (data.user) {
        set({ user: data.user });
      }
      if (payload.preferred_locale) {
        useI18nStore.getState().setLocale(payload.preferred_locale);
      }
      return true;
    } catch {
      return false;
    }
  },

  markOnboardingSeen: () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
      } catch {
        // ignore
      }
    }
    set({ hasSeenOnboarding: true });
  },

  clearError: () => set({ error: null }),
  clearVerificationWarning: () => set({ verificationWarning: null }),
}));
