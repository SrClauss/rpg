import { create } from 'zustand';

export interface TokenPack {
  id: string;
  tokens: number;
  price_usd_cents: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price_usd_cents: number;
  monthly_tokens: number;
  rollover_cap: number;
  pack_discount_pct: number;
}

export interface LedgerEntry {
  id: string;
  entry_type: string;
  starter_delta: number;
  sub_delta: number;
  pack_delta: number;
  total_delta: number;
  balance_after: number;
  status: string;
  metadata_json?: string | null;
  created_at: string;
}

interface BillingState {
  starterBalance: number;
  subBalance: number;
  packBalance: number;
  totalBalance: number;
  packs: TokenPack[];
  subscriptions: SubscriptionPlan[];
  ledger: LedgerEntry[];
  isPricingOpen: boolean;
  setPricingOpen: (open: boolean) => void;
  fetchCatalog: () => Promise<void>;
  fetchBalance: (userId: string) => Promise<void>;
  fetchLedger: (token?: string | null, userId?: string) => Promise<void>;
  startCheckout: (userId: string, priceId: string, mode: 'payment' | 'subscription') => Promise<string | null>;
  openPortal: (token: string) => Promise<string | null>;
}

const API_BASE = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL || 'http://localhost:3001';

export const useBillingStore = create<BillingState>((set) => ({
  starterBalance: 0,
  subBalance: 0,
  packBalance: 0,
  totalBalance: 0,
  packs: [
    { id: 'pack_100', tokens: 100, price_usd_cents: 499 },
    { id: 'pack_500', tokens: 500, price_usd_cents: 1999 },
    { id: 'pack_2000', tokens: 2000, price_usd_cents: 6999 },
  ],
  subscriptions: [
    {
      id: 'guildmaster_pro_monthly',
      name: 'Guildmaster Pro',
      price_usd_cents: 1499,
      monthly_tokens: 450,
      rollover_cap: 900,
      pack_discount_pct: 15,
    },
  ],
  ledger: [],
  isPricingOpen: false,
  setPricingOpen: (open) => set({ isPricingOpen: open }),
  fetchCatalog: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/billing/catalog`);
      if (!res.ok) return;
      const data = await res.json();
      set({
        packs: data.packs ?? [],
        subscriptions: data.subscriptions ?? [],
      });
    } catch {
      // Offline fallback keeps default catalog
    }
  },
  fetchBalance: async (userId: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/billing/balance?user_id=${encodeURIComponent(userId)}`);
      if (!res.ok) return;
      const data = await res.json();
      set({
        starterBalance: data.starter_balance ?? 0,
        subBalance: data.sub_balance ?? 0,
        packBalance: data.pack_balance ?? 0,
        totalBalance: data.total_balance ?? 0,
      });
    } catch {
      // Keep local balance when offline
    }
  },
  fetchLedger: async (token?: string | null, userId?: string) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const qs = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
      const res = await fetch(`${API_BASE}/api/billing/ledger${qs}`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      set({ ledger: Array.isArray(data.entries) ? data.entries : [] });
    } catch {
      // ignore offline errors
    }
  },
  startCheckout: async (userId: string, priceId: string, mode: 'payment' | 'subscription') => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
      const res = await fetch(`${API_BASE}/api/billing/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          price_id: priceId,
          mode,
          success_url: `${origin}/app/billing?status=success`,
          cancel_url: `${origin}/app/billing?status=cancel`,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.checkout_url ?? null;
    } catch {
      return null;
    }
  },
  openPortal: async (token: string) => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
      const res = await fetch(`${API_BASE}/api/billing/portal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ return_url: `${origin}/app/billing` }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.portal_url ?? null;
    } catch {
      return null;
    }
  },
}));
