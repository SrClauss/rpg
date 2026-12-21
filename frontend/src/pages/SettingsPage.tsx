import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Webhook, Trash2, Plus, Loader2 } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useI18nStore } from '../stores/useI18nStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import type { Locale } from '../i18n/translations';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

interface CampaignSummary {
  id: string;
  title: string;
}

interface OutboundWebhook {
  id: string;
  url: string;
  events: string[];
  is_active: boolean;
  created_at: string;
}

const WEBHOOK_EVENTS = [
  { id: 'turn_processed', pt: 'Turno processado', en: 'Turn processed', es: 'Turno procesado' },
  { id: 'scene_started', pt: 'Nova cena iniciada', en: 'Scene started', es: 'Nueva escena iniciada' },
  { id: 'player_joined', pt: 'Jogador entrou', en: 'Player joined', es: 'Jugador unido' },
  { id: 'campaign_concluded', pt: 'Campanha concluída', en: 'Campaign concluded', es: 'Campaña concluida' },
] as const;

export const SettingsPage: React.FC = () => {
  const { user, token, updateProfile } = useAuthStore();
  const { setLocale } = useI18nStore();
  const { locale, jt } = useJourneyI18n();

  const L = (pt: string, en: string, es: string) =>
    locale === 'en' ? en : locale === 'es' ? es : pt;

  const isPro = user?.plan === 'host_pro';

  // Profile state
  const [name, setName] = useState(user?.name || '');
  const [preferredLocale, setPreferredLocale] = useState<Locale>(locale);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Webhooks state (host_pro)
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [webhooks, setWebhooks] = useState<OutboundWebhook[]>([]);
  const [webhooksLoading, setWebhooksLoading] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['turn_processed', 'scene_started']);
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [deletingWebhookId, setDeletingWebhookId] = useState<string | null>(null);
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [webhookSuccess, setWebhookSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = {};
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }, [token]);

  const loadWebhooks = useCallback(
    async (campaignId: string) => {
      if (!campaignId) {
        setWebhooks([]);
        return;
      }
      setWebhooksLoading(true);
      setWebhookError(null);
      try {
        const res = await fetch(
          `${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/webhooks`,
          { headers: authHeaders() }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setWebhookError(data.message || `HTTP ${res.status}`);
          return;
        }
        setWebhooks(Array.isArray(data.webhooks) ? data.webhooks : []);
      } catch {
        setWebhookError(
          L(
            'Erro de conexão ao carregar webhooks.',
            'Connection error while loading webhooks.',
            'Error de conexión al cargar webhooks.'
          )
        );
      } finally {
        setWebhooksLoading(false);
      }
    },
    [authHeaders, locale]
  );

  useEffect(() => {
    if (!isPro || !token) return;
    let active = true;
    const loadCampaigns = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/campaigns`, { headers: authHeaders() });
        if (!res.ok || !active) return;
        const data = await res.json().catch(() => []);
        const rawList = Array.isArray(data) ? data : data.campaigns ?? [];
        const mapped: CampaignSummary[] = rawList
          .map((c: Record<string, unknown>) => ({
            id: String(c.id ?? c.campaign_id ?? ''),
            title: String(c.title ?? c.name ?? c.id ?? 'Campaign'),
          }))
          .filter((c: CampaignSummary) => c.id.length > 0);
        if (!active) return;
        setCampaigns(mapped);
        if (mapped.length > 0) {
          setSelectedCampaignId((prev) => prev || mapped[0].id);
        }
      } catch {
        // ignore campaign list failure; user sees empty state
      }
    };
    void loadCampaigns();
    return () => {
      active = false;
    };
  }, [isPro, token, authHeaders]);

  useEffect(() => {
    if (isPro && selectedCampaignId) {
      void loadWebhooks(selectedCampaignId);
    }
  }, [isPro, selectedCampaignId, loadWebhooks]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setSaved(false);
    setSavingProfile(true);
    try {
      const ok = await updateProfile({ name: name.trim(), preferred_locale: preferredLocale });
      if (ok) {
        setLocale(preferredLocale);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } else {
        setProfileError(
          L(
            'Não foi possível salvar seu perfil. Tente novamente.',
            'Could not save your profile. Please try again.',
            'No se pudo guardar tu perfil. Inténtalo de nuevo.'
          )
        );
      }
    } catch {
      setProfileError(
        L(
          'Erro de conexão ao salvar perfil.',
          'Connection error while saving profile.',
          'Error de conexión al guardar el perfil.'
        )
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleEvent = (eventId: string) => {
    setSelectedEvents((prev) =>
      prev.includes(eventId) ? prev.filter((e) => e !== eventId) : [...prev, eventId]
    );
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setWebhookError(null);
    setWebhookSuccess(null);

    const trimmedUrl = webhookUrl.trim();
    if (!selectedCampaignId || !trimmedUrl) {
      setWebhookError(
        L(
          'Selecione uma campanha e informe a URL do webhook.',
          'Select a campaign and enter the webhook URL.',
          'Selecciona una campaña e ingresa la URL del webhook.'
        )
      );
      return;
    }

    setSavingWebhook(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/campaigns/${encodeURIComponent(selectedCampaignId)}/webhooks`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          body: JSON.stringify({
            url: trimmedUrl,
            secret: webhookSecret.trim() || 'guildmaster_webhook_secret',
            events: selectedEvents,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWebhookError(
          data.message ||
            L(
              `Falha ao salvar webhook (HTTP ${res.status}).`,
              `Failed to save webhook (HTTP ${res.status}).`,
              `Error al guardar el webhook (HTTP ${res.status}).`
            )
        );
        return;
      }

      setWebhooks((prev) => [
        {
          id: String(data.id),
          url: String(data.url ?? trimmedUrl),
          events: Array.isArray(data.events) ? data.events : selectedEvents,
          is_active: data.is_active !== false,
          created_at: String(data.created_at ?? new Date().toISOString()),
        },
        ...prev,
      ]);
      setWebhookUrl('');
      setWebhookSecret('');
      setWebhookSuccess(
        L(
          'Webhook salvo com sucesso!',
          'Webhook saved successfully!',
          '¡Webhook guardado con éxito!'
        )
      );
      setTimeout(() => setWebhookSuccess(null), 3000);
    } catch {
      setWebhookError(
        L(
          'Erro de conexão ao salvar webhook.',
          'Connection error while saving webhook.',
          'Error de conexión al guardar el webhook.'
        )
      );
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleDeleteWebhook = async (wid: string) => {
    if (!selectedCampaignId || deletingWebhookId) return;
    setWebhookError(null);
    setDeletingWebhookId(wid);
    try {
      const res = await fetch(
        `${API_BASE}/api/campaigns/${encodeURIComponent(selectedCampaignId)}/webhooks/${encodeURIComponent(wid)}`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWebhookError(data.message || `HTTP ${res.status}`);
        return;
      }
      setWebhooks((prev) => prev.filter((w) => w.id !== wid));
    } catch {
      setWebhookError(
        L(
          'Erro de conexão ao remover webhook.',
          'Connection error while removing webhook.',
          'Error de conexión al eliminar el webhook.'
        )
      );
    } finally {
      setDeletingWebhookId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{jt('settingsTitle')}</h1>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
      >
        <h2 className="text-sm font-bold text-sky-400">{jt('settingsProfileTitle')}</h2>

        {profileError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{profileError}</span>
          </div>
        )}

        <div>
          <label htmlFor="profile-name" className="block text-xs text-slate-300 mb-1">
            {jt('fieldName')}
          </label>
          <input
            id="profile-name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <span className="block text-xs text-slate-300 mb-1">{jt('wizardNarrativeLocale')}</span>
          <div className="flex gap-2" role="group" aria-label={jt('wizardNarrativeLocale')}>
            {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setPreferredLocale(loc)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer border ${
                  preferredLocale === loc
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
          >
            {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {jt('save')}
          </button>
          {saved && (
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              {jt('settingsSaved')}
            </span>
          )}
        </div>
      </form>

      <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-purple-300 font-bold text-sm">
            <Webhook className="w-4 h-4" />
            <span>{jt('settingsWebhooksTitle')}</span>
          </div>
          {isPro && (
            <span className="px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-600/60 text-purple-200 text-[10px] font-bold">
              HOST PRO
            </span>
          )}
        </div>

        {!isPro ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-400">{jt('settingsWebhooksProOnly')}</p>
            <Link
              to="/app/billing"
              className="inline-block px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
            >
              {jt('billingSubscribePro')}
            </Link>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 space-y-2">
            <p>
              {L(
                'Crie sua primeira campanha para configurar webhooks de saída para Discord ou Slack.',
                'Create your first campaign to configure outbound webhooks for Discord or Slack.',
                'Crea tu primera campaña para configurar webhooks de salida para Discord o Slack.'
              )}
            </p>
            <Link
              to="/app/new-campaign"
              className="inline-block px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs"
            >
              {L('Criar Campanha', 'Create Campaign', 'Crear Campaña')}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              {L(
                'Envie notificações automáticas de turnos, cenas e eventos da campanha para Discord ou Slack.',
                'Send automatic turn, scene, and campaign event notifications to Discord or Slack.',
                'Envía notificaciones automáticas de turnos, escenas y eventos de campaña a Discord o Slack.'
              )}
            </p>

            {webhookError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{webhookError}</span>
              </div>
            )}

            {webhookSuccess && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{webhookSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateWebhook} className="space-y-3">
              <div>
                <label htmlFor="webhook-campaign" className="block text-xs text-slate-300 mb-1">
                  {L('Campanha', 'Campaign', 'Campaña')}
                </label>
                <select
                  id="webhook-campaign"
                  name="campaignId"
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="webhook-url" className="block text-xs text-slate-300 mb-1">
                  {L('URL do Webhook (Discord / Slack)', 'Webhook URL (Discord / Slack)', 'URL del Webhook (Discord / Slack)')}
                </label>
                <input
                  id="webhook-url"
                  name="webhookUrl"
                  type="url"
                  required
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label htmlFor="webhook-secret" className="block text-xs text-slate-300 mb-1">
                  {L('Segredo HMAC (opcional)', 'HMAC Secret (optional)', 'Secreto HMAC (opcional)')}
                </label>
                <input
                  id="webhook-secret"
                  name="webhookSecret"
                  type="text"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder={L('Chave para assinatura de payload', 'Signing key for payloads', 'Clave para firma de payloads')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <span className="block text-xs text-slate-300 mb-1.5">
                  {L('Eventos monitorados', 'Subscribed events', 'Eventos monitoreados')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {WEBHOOK_EVENTS.map((ev) => {
                    const active = selectedEvents.includes(ev.id);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => toggleEvent(ev.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          active
                            ? 'bg-purple-600/30 border-purple-400 text-purple-100'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {L(ev.pt, ev.en, ev.es)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingWebhook || !webhookUrl.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
              >
                {savingWebhook ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                {savingWebhook
                  ? L('Salvando...', 'Saving...', 'Guardando...')
                  : L('Salvar Webhook', 'Save Webhook', 'Guardar Webhook')}
              </button>
            </form>

            {/* Configured Webhooks List */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <h3 className="text-xs font-bold text-slate-300">
                {L('Webhooks configurados', 'Configured webhooks', 'Webhooks configurados')} ({webhooks.length})
              </h3>
              {webhooksLoading ? (
                <div className="text-xs text-slate-500">{jt('loading')}</div>
              ) : webhooks.length === 0 ? (
                <div className="text-xs text-slate-500">
                  {L(
                    'Nenhum webhook configurado nesta campanha.',
                    'No webhooks configured for this campaign.',
                    'No hay webhooks configurados para esta campaña.'
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {webhooks.map((wh) => (
                    <div
                      key={wh.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-mono text-slate-200 truncate">{wh.url}</div>
                        <div className="flex flex-wrap gap-1">
                          {(wh.events ?? []).map((ev) => (
                            <span
                              key={ev}
                              className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                            >
                              {ev}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={deletingWebhookId === wh.id}
                        onClick={() => void handleDeleteWebhook(wh.id)}
                        className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-800 cursor-pointer shrink-0"
                        title={L('Remover webhook', 'Delete webhook', 'Eliminar webhook')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
