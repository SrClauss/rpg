import { useCallback, useState } from 'react';
import { useAuthStore } from '../stores/useAuthStore';
import { useBillingStore } from '../stores/useBillingStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

/**
 * Shared hook to manage active Babel real-time translation state and
 * translate individual party chat / narrative messages on demand.
 */
export function useBabelMessageTranslator(roomId: string) {
  const { user, token } = useAuthStore();
  const { fetchBalance } = useBillingStore();
  const { locale, jt } = useJourneyI18n();

  const [babelActive, setBabelActive] = useState(false);
  const [babelTarget, setBabelTarget] = useState<string>(locale === 'en' ? 'pt' : 'en');
  const [translatedById, setTranslatedById] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [babelError, setBabelError] = useState<string | null>(null);

  const handleModeChange = useCallback((enabled: boolean, targetLocale: string) => {
    setBabelActive(enabled);
    setBabelTarget(targetLocale);
  }, []);

  const translateMessage = useCallback(
    async (msgId: string, text: string) => {
      if (!text.trim() || translatingId) return;
      setTranslatingId(msgId);
      setBabelError(null);
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${API_BASE}/api/babel/translate`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            text,
            source_locale: locale || 'pt',
            target_locale: babelTarget,
            room_id: roomId || undefined,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setBabelError(data.message || `${jt('tableBabelMsgError')} (HTTP ${res.status})`);
          return;
        }
        if (data.translated_text) {
          setTranslatedById((prev) => ({
            ...prev,
            [`${msgId}:${babelTarget}`]: String(data.translated_text),
          }));
        }
        if (user?.id) {
          void fetchBalance(user.id);
        }
      } catch {
        setBabelError(jt('tableBabelMsgError'));
      } finally {
        setTranslatingId(null);
      }
    },
    [translatingId, token, locale, babelTarget, roomId, jt, user?.id, fetchBalance]
  );

  const getTranslation = useCallback(
    (msgId: string): string | undefined => translatedById[`${msgId}:${babelTarget}`],
    [translatedById, babelTarget]
  );

  return {
    babelActive,
    babelTarget,
    translatingId,
    babelError,
    handleModeChange,
    translateMessage,
    getTranslation,
  };
}
