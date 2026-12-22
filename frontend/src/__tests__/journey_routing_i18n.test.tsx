import { describe, it, expect, beforeEach } from 'vitest';
import { journeyTranslations, type JourneyTranslationKey } from '../i18n/journeyTranslations';
import { useAuthStore } from '../stores/useAuthStore';
import { sanitizeNextPath } from '../router/RouteGuards';

describe('Journey i18n parity & AuthStore defaults', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      token: null,
      isInitialized: true,
      isLoading: false,
      error: null,
    });
  });

  it('has complete key parity across pt, en, and es in journeyTranslations', () => {
    const ptKeys = Object.keys(journeyTranslations.pt) as JourneyTranslationKey[];
    const enKeys = Object.keys(journeyTranslations.en) as JourneyTranslationKey[];
    const esKeys = Object.keys(journeyTranslations.es) as JourneyTranslationKey[];

    expect(enKeys).toEqual(ptKeys);
    expect(esKeys).toEqual(ptKeys);

    for (const key of ptKeys) {
      expect(journeyTranslations.pt[key].length).toBeGreaterThan(0);
      expect(journeyTranslations.en[key].length).toBeGreaterThan(0);
      expect(journeyTranslations.es[key].length).toBeGreaterThan(0);
    }
  });

  it('initializes unauthenticated by default', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
  });

  it('blocks open redirects in sanitizeNextPath while preserving valid internal paths', () => {
    expect(sanitizeNextPath('/join/ABCD')).toBe('/join/ABCD');
    expect(sanitizeNextPath('/app/settings?tab=profile')).toBe('/app/settings?tab=profile');
    expect(sanitizeNextPath('//evil.com/phish')).toBe('/app');
    expect(sanitizeNextPath('https://evil.com')).toBe('/app');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/app');
    expect(sanitizeNextPath(null)).toBe('/app');
  });
});
