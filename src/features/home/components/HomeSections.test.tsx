import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { authReducer } from '@/features/auth/slices/authSlice';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogProductItem } from '@/features/catalog/types';
import { HomeHeroBanner } from './HomeHeroBanner';
import { HomeOccasionGifts } from './HomeOccasionGifts';

const pushMock = vi.fn<(url: string) => void>();

vi.mock(import('next/navigation'), () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn<() => void>(),
    back: vi.fn<() => void>(),
    forward: vi.fn<() => void>(),
    refresh: vi.fn<() => void>(),
    prefetch: vi.fn<() => void>(),
    bfcacheId: '',
  }),
}));

const buildAuthStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
    },
    preloadedState: {
      auth: {
        user: {
          id: 1,
          email: 'phong@giftmatch.vn',
          name: 'Phong Nguyễn',
          firstName: 'Phong',
          initials: 'PN',
          coinBalance: 100,
          tier: 'FREE',
          notificationsCount: 0,
        },
        isAuthenticated: true,
        notifications: [],
        status: 'idle' as const,
        errorMessage: null,
        pendingEmail: null,
      },
    },
  });

const SAMPLE_PRODUCT: CatalogProductItem = {
  id: 1,
  sku: 'GM-NOEL-001',
  name: 'Nến thơm gỗ tuyết tùng',
  slug: 'nen-thom-go-tuyet-tung',
  description: 'Nến thơm hương gỗ tuyết tùng ấm áp.',
  price: 250_000,
  originalPrice: 300_000,
  thumbnailUrl: '',
  images: [],
  affiliateUrl: 'https://shopee.vn/item/1',
  merchantSource: 'SHOPEE',
  externalItemId: 'sp-001',
  customMeaningText: 'Ấm áp mùa lễ hội',
  rating: 4.9,
  reviewCount: 42,
  clickCount: 18,
  status: 'ACTIVE',
  tagSlugs: ['giang-sinh'],
  meaningSlugs: ['am-ap'],
  tags: [],
  meanings: [],
};

describe('Home Hero & Occasion Sections', () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.restoreAllMocks();
  });

  it('renders personalized hero greeting and navigates via quick prompt pills and search input', async () => {
    await render(
      <Provider store={buildAuthStore()}>
        <HomeHeroBanner />
      </Provider>,
    );

    await expect
      .element(page.getByRole('heading', { name: 'Chào Phong! Hôm nay tặng quà cho ai?' }))
      .toBeVisible();
    await expect.element(page.getByText('Trợ lý chọn quà AI')).toBeVisible();

    await page.getByRole('button', { name: 'Quà biếu sếp' }).click();
    expect(pushMock).toHaveBeenCalledWith(
      `/goi-y-qua?q=${encodeURIComponent('Sếp, quà cảm ơn tinh tế, 500k')}`,
    );

    const searchInput = page.getByLabelText('Mô tả người nhận và dịp tặng quà');
    await searchInput.fill('Sinh nhật mẹ 500k');
    await page.getByRole('button', { name: 'Tìm quà' }).click();

    expect(pushMock).toHaveBeenCalledWith(
      `/goi-y-qua?q=${encodeURIComponent('Sinh nhật mẹ 500k')}`,
    );
  });

  it('renders all six holiday cards with inline SVG illustrations and live catalog counts', async () => {
    vi.spyOn(catalogApi, 'listProducts').mockResolvedValue([SAMPLE_PRODUCT, SAMPLE_PRODUCT]);

    const { container } = await render(<HomeOccasionGifts />);

    await expect.element(page.getByText('Giáng sinh')).toBeVisible();
    await expect.element(page.getByText('Tết Nguyên Đán')).toBeVisible();
    await expect.element(page.getByText('Lễ Tình nhân')).toBeVisible();
    await expect.element(page.getByText('Quốc tế Phụ nữ')).toBeVisible();
    await expect.element(page.getByText('Phụ nữ Việt Nam')).toBeVisible();
    await expect.element(page.getByText('Nhà giáo Việt Nam')).toBeVisible();
    await expect.element(page.getByText('2 gợi ý quà thật').first()).toBeVisible();

    const holidayLinks = container.querySelectorAll('a[href^="/kho-qua?tag="]');
    expect(holidayLinks).toHaveLength(6);

    for (const link of holidayLinks) {
      expect(link.querySelector('svg[viewBox="0 0 56 56"]')).not.toBeNull();
    }
  });

  it('renders single-line month headers with distinct seasonal tones across all six holiday date tiles', async () => {
    vi.spyOn(catalogApi, 'listProducts').mockResolvedValue([SAMPLE_PRODUCT]);

    const { container } = await render(<HomeOccasionGifts />);

    await expect.element(page.getByText('THÁNG 12')).toBeVisible();

    const expectedMonths = new Set([
      'THÁNG 12',
      'TẾT ÂM',
      'THÁNG 02',
      'THÁNG 03',
      'THÁNG 10',
      'THÁNG 11',
    ]);
    const headerSpans = [...container.querySelectorAll('span')].filter((span) =>
      expectedMonths.has(span.textContent?.trim() ?? ''),
    );

    expect(headerSpans).toHaveLength(6);

    const maxHeaderHeight = Math.max(
      ...headerSpans.map((span) => span.getBoundingClientRect().height),
    );
    expect(maxHeaderHeight).toBeLessThanOrEqual(24);

    const headerClasses = headerSpans.map((span) => span.className);
    expect(headerClasses.every((cls) => cls.includes('whitespace-nowrap'))).toBeTruthy();

    const headerBgClasses = headerClasses.map((cls) =>
      cls.split(' ').find((token) => token.startsWith('bg-')),
    );
    expect(new Set(headerBgClasses).size).toBe(6);
  });
});
