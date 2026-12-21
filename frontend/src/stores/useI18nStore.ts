import { create } from 'zustand';
import { Locale, TranslationKey, translations } from '../i18n/translations';

const STORAGE_KEY = 'rpg_locale';

function getInitialLocale(): Locale {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'pt';
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en' || saved === 'es') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'pt';
}

interface I18nState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

export const useI18nStore = create<I18nState>((set, get) => ({
  locale: getInitialLocale(),
  setLocale: (locale: Locale) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, locale);
      } catch {
        // Ignore storage write errors
      }
    }
    set({ locale });
  },
  t: (key: TranslationKey) => {
    const currentLocale = get().locale;
    return translations[currentLocale][key] ?? translations.pt[key] ?? key;
  },
}));
