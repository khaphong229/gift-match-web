import { describe, expect, it } from 'vitest';
import { routing } from '@/libs/I18nRouting';
import { AppConfig } from './AppConfig';

describe('AppConfig configuration', () => {
  describe('I18n configuration', () => {
    it('sets Vietnamese as the default locale', () => {
      expect(AppConfig.i18n.defaultLocale).toBe('vi');
      expect(routing.defaultLocale).toBe('vi');
    });

    it('uses as-needed locale prefixing', () => {
      expect(AppConfig.i18n.localePrefix).toBe('as-needed');
      expect(routing.localePrefix).toBe('as-needed');
    });

    it('disables browser locale auto-detection to prevent automatic redirection to /en', () => {
      expect(AppConfig.i18n.localeDetection).toBeFalsy();
      expect(routing.localeDetection).toBeFalsy();
    });

    it('supports vi, en, and fr locales', () => {
      expect(AppConfig.i18n.locales).toStrictEqual(['vi', 'en', 'fr']);
      expect(routing.locales).toStrictEqual(['vi', 'en', 'fr']);
    });
  });
});
