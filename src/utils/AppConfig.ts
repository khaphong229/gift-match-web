import { enUS, frFR, viVN } from '@clerk/localizations';
import type { LocalizationResource } from '@clerk/shared/types';
import type { LocalePrefixMode } from 'next-intl/routing';

/** Locale prefix strategy for next-intl routing. */
const localePrefix: LocalePrefixMode = 'as-needed';

/** Centralized application configuration for GiftMatch Web. */
export const AppConfig = {
  name: 'GiftMatch',
  i18n: {
    locales: ['en', 'fr', 'vi'],
    defaultLocale: 'en',
    localePrefix,
  },
};

const supportedLocales: Record<string, LocalizationResource> = {
  en: enUS,
  fr: frFR,
  vi: viVN,
};

export const ClerkLocalizations = {
  defaultLocale: enUS,
  supportedLocales,
};
