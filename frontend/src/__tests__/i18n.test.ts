import { describe, it, expect, beforeEach } from 'vitest';
import { useI18nStore } from '../stores/useI18nStore';
import { translations, type TranslationKey } from '../i18n/translations';

const storageMap = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => storageMap.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storageMap.set(key, value);
  },
  clear: () => {
    storageMap.clear();
  },
};

if (typeof globalThis.window === 'undefined') {
  (globalThis as unknown as { window: { localStorage: typeof mockLocalStorage } }).window = {
    localStorage: mockLocalStorage,
  };
}

describe('useI18nStore & translations', () => {
  beforeEach(() => {
    storageMap.clear();
    useI18nStore.setState({ locale: 'pt' });
  });

  it('defaults to pt locale', () => {
    const state = useI18nStore.getState();
    expect(state.locale).toBe('pt');
    expect(state.t('scenePanel')).toBe('Painel da Cena');
    expect(state.t('fogOn')).toBe('Névoa: ON');
  });

  it('switches to en and es and persists to localStorage', () => {
    const { setLocale } = useI18nStore.getState();

    setLocale('en');
    expect(useI18nStore.getState().locale).toBe('en');
    expect(window.localStorage.getItem('rpg_locale')).toBe('en');
    expect(useI18nStore.getState().t('scenePanel')).toBe('Scene Panel');
    expect(useI18nStore.getState().t('passTurn')).toBe('End Turn');

    setLocale('es');
    expect(useI18nStore.getState().locale).toBe('es');
    expect(window.localStorage.getItem('rpg_locale')).toBe('es');
    expect(useI18nStore.getState().t('scenePanel')).toBe('Panel de Escena');
    expect(useI18nStore.getState().t('fogOff')).toBe('Niebla: OFF');
  });

  it('has complete parity across pt, en, and es translation keys', () => {
    const ptKeys = Object.keys(translations.pt) as TranslationKey[];
    const enKeys = Object.keys(translations.en) as TranslationKey[];
    const esKeys = Object.keys(translations.es) as TranslationKey[];

    expect(enKeys).toEqual(ptKeys);
    expect(esKeys).toEqual(ptKeys);

    for (const key of ptKeys) {
      expect(typeof translations.pt[key]).toBe('string');
      expect(typeof translations.en[key]).toBe('string');
      expect(typeof translations.es[key]).toBe('string');
    }
  });
});
