import type { GiftMatchModuleDescriptor, GiftMatchPillar } from '@/types/GiftMatch';

/**
 * Global operational limits and timeouts from GiftMatch FRS MVP (M00-M10).
 */
export const GiftMatchLimits = {
  apiTimeoutMs: 15_000,
  defaultPageSize: 20,
  maxRecipientsPerUser: 50,
  maxWishlistItemsPerUser: 200,
  maxMatchResults: 36,
  freePriceCompareDailyLimit: 3,
  priceCompareCoinCost: 20,
  dailyTaskCoinCap: 150,
  affiliateClickDedupSeconds: 30,
} as const;

/**
 * Registry of the 12 GiftMatch MVP modules (M00-M11) mapped to their primary web routes.
 */
export const GiftMatchModules: readonly GiftMatchModuleDescriptor[] = [
  {
    code: 'M00',
    pillar: 'Core',
    priority: 'P0',
    sprint: 'S1',
    routePath: '/',
  },
  {
    code: 'M01',
    pillar: 'Core',
    priority: 'P0',
    sprint: 'S1',
    routePath: '/dang-nhap',
  },
  {
    code: 'M02',
    pillar: 'Give',
    priority: 'P0',
    sprint: 'S2',
    routePath: '/dashboard',
  },
  {
    code: 'M03',
    pillar: 'Give',
    priority: 'P0',
    sprint: 'S1-S2',
    routePath: '/portfolio',
  },
  {
    code: 'M04',
    pillar: 'Give',
    priority: 'P0',
    sprint: 'S3',
    routePath: '/dashboard',
  },
  {
    code: 'M05',
    pillar: 'Give',
    priority: 'P1',
    sprint: 'S2',
    routePath: '/dashboard',
  },
  {
    code: 'M06',
    pillar: 'Remind',
    priority: 'P0',
    sprint: 'S3-S4',
    routePath: '/dashboard',
  },
  {
    code: 'M07',
    pillar: 'Discover',
    priority: 'P0',
    sprint: 'S2-S3',
    routePath: '/',
  },
  {
    code: 'M08',
    pillar: 'Discover',
    priority: 'P1',
    sprint: 'S1-S2',
    routePath: '/dashboard',
  },
  {
    code: 'M09',
    pillar: 'Discover',
    priority: 'P1',
    sprint: 'S4',
    routePath: '/goi-cao-cap',
  },
  {
    code: 'M10',
    pillar: 'Engagement',
    priority: 'P1',
    sprint: 'S2-S4',
    routePath: '/dashboard',
  },
  {
    code: 'M11',
    pillar: 'Core',
    priority: 'P0',
    sprint: 'S4',
    routePath: '/about',
  },
];

/**
 * Formats an integer amount into Vietnamese Dong display format (FRS §3.3).
 * @param amount The monetary value in VND.
 * @returns The formatted string with dot thousand separators and 'đ' suffix.
 */
export const formatCurrencyVnd = (amount: number) => {
  const safeAmount = Math.max(0, Math.round(amount));
  const formatted = safeAmount.toString().replaceAll(/\B(?=(\d{3})+(?!\d))/gu, '.');

  return `${formatted}đ`;
};

/**
 * Determines whether an input value has reached its maximum character limit (FRS §3.3 MSG-COM-06).
 * @param value The raw input text.
 * @param maxLength The maximum allowed Unicode character count.
 * @returns True when the normalized trimmed length is at or above maxLength.
 */
export const isCharLimitReached = (value: string, maxLength: number) => {
  if (maxLength <= 0) {
    return false;
  }

  return value.normalize('NFC').trim().length >= maxLength;
};

/**
 * Filters the GiftMatch MVP module registry by product pillar.
 * @param pillar The target GiftMatch pillar to filter by.
 * @returns The list of module descriptors belonging to the specified pillar.
 */
export const getGiftMatchModulesByPillar = (pillar: GiftMatchPillar) =>
  GiftMatchModules.filter((moduleItem) => moduleItem.pillar === pillar);
