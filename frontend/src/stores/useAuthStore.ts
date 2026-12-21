import { create } from 'zustand';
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

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  hasSeenOnboarding: boolean;

  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, locale: Locale) => Promise<boolean>;
  logout: () => Promise<void>;
  verifyEmail: (verificationToken: string) => Promise<{ ok: boolean; message: string }>;
  resendVerification: () => Promise<{ ok: boolean; message: string }>;
  updateProfile: (payload: { name?: string; preferred_locale?: Locale }) => Promise<boolean>;
  markOnboardingSeen: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: readStoredToken(),
  isInitialized: false,
  isLoading: false,
  error: null,
  hasSeenOnboarding:
    typeof window !== 'undefined' &&
    window.localStorage?.getItem(ONBOARDING_STORAGE_KEY) === '1',

  bootstrap: async () => {
    const token = readStoredToken();
    if (!token) {
      set({ user: null, token: null, isInitialized: true });
      return;
    }
    set({ isLoading: true });
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        writeStoredToken(null);
        set({ user: null, token: null, isInitialized: true, isLoading: false });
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
      set({ isInitialized: true, isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        set({ isLoading: false, error: data.message || 'Falha ao entrar.' });
        return false;
      }
      writeStoredToken(data.token);
      const user: AuthUser = data.user;
      if (user?.preferred_locale === 'pt' || user?.preferred_locale === 'en' || user?.preferred_locale === 'es') {
        useI18nStore.getState().setLocale(user.preferred_locale);
      }
      set({ user, token: data.token, isLoading: false, isInitialized: true, error: null });
      if (user?.id) {
        void useBillingStore.getState().fetchBalance(user.id);
      }
      return true;
    } catch {
      set({ isLoading: false, error: 'Erro de conexão com o servidor.' });
      return false;
    }
  },

  register: async (name: string, email: string, password: string, locale: Locale) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, preferred_locale: locale }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        set({ isLoading: false, error: data.message || 'Erro ao criar conta.' });
        return false;
      }
      writeStoredToken(data.token);
      const user: AuthUser = data.user;
      set({ user, token: data.token, isLoading: false, isInitialized: true, error: null });
      if (user?.id) {
        void useBillingStore.getState().fetchBalance(user.id);
      }
      return true;
    } catch {
      set({ isLoading: false, error: 'Erro de conexão com o servidor.' });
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
    writeStoredToken(null);
    set({ user: null, token: null, error: null });
  },

  verifyEmail: async (verificationToken: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: verificationToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, message: data.message || 'Token inválido.' };
      }
      if (data.user) {
        set({ user: data.user });
        void useBillingStore.getState().fetchBalance(data.user.id);
      }
      return { ok: true, message: data.message || 'E-mail verificado!' };
    } catch {
      return { ok: false, message: 'Erro de conexão com o servidor.' };
    }
  },

  resendVerification: async () => {
    const token = get().token;
    if (!token) return { ok: false, message: 'Sessão expirada.' };
    try {
      const res = await fetch(`${API_BASE}/api/auth/resend-verification`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, message: data.message || '' };
    } catch {
      return { ok: false, message: 'Erro de conexão.' };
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
}));
