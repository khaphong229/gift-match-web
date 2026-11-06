import { enUS, frFR, viVN } from '@clerk/localizations';
import type { LocalizationResource } from '@clerk/shared/types';
import type { LocalePrefixMode } from 'next-intl/routing';

/** Locale prefix strategy for next-intl routing. */
const localePrefix: LocalePrefixMode = 'as-needed';

/** Centralized application configuration for GiftMatch Web. */
export const AppConfig = {
  name: 'GiftMatch',
  i18n: {
    locales: ['vi', 'en', 'fr'],
    defaultLocale: 'vi',
    localePrefix,
    localeDetection: false,
  },
};

const supportedLocales: Record<string, LocalizationResource> = {
  vi: viVN,
  en: enUS,
  fr: frFR,
};

export const ClerkLocalizations = {
  defaultLocale: viVN,
  supportedLocales,
};
