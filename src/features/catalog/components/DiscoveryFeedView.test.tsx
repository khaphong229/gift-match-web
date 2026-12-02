/**
 * Browser UI test cho màn hình Khám phá hằng ngày DiscoveryFeedView (M07).
 */

import { NextIntlClientProvider } from 'next-intl';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import messages from '@/locales/vi.json';
import { makeStore } from '@/stores/store';
import { catalogApi } from '../services/catalogApi';
import { DiscoveryFeedView } from './DiscoveryFeedView';

describe(DiscoveryFeedView, () => {
  it('renders todays meaning, budget tabs, deals, trending, and daily ideas', async () => {
    const sampleItem = {
      id: 105,
      sku: 'GM-CANDLE-105',
      name: 'Nến Thơm Tinh Dầu Oải Hương',
      slug: 'nen-thom-oai-huong',
      description: null,
      price: 89_000,
      originalPrice: 120_000,
      thumbnailUrl: '',
      images: [],
      affiliateUrl: 'https://shopee.vn/candle-105',
      merchantSource: 'TIKTOK',
      externalItemId: null,
      customMeaningText: 'Ánh sáng ấm áp cho mỗi buổi tối an yên',
      rating: 4.8,
      reviewCount: 95,
      clickCount: 64,
      status: 'ACTIVE' as const,
      tagSlugs: ['nen-thom'],
      meaningSlugs: ['binh-an'],
      tags: [],
      meanings: [],
    };

    vi.spyOn(catalogApi, 'getDiscoveryHome').mockResolvedValue({
      todaysMeaning: {
        slug: 'biet-on',
        title: 'Biết ơn & Trân quý',
        description: 'Thể hiện tấm lòng trân trọng đến người dẫn dắt.',
        quote: 'Chén trà ấm thay lời cảm ơn chưa kịp nói.',
        featuredProducts: [sampleItem],
      },
      featuredDeals: [sampleItem],
      dailyGiftIdeas: [sampleItem],
      trendingProducts: [sampleItem],
      under100kCollection: [sampleItem],
      under500kCollection: [sampleItem],
      collections: [],
    });
    vi.spyOn(catalogApi, 'getUserWishedProductIds').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'getUserRecipients').mockResolvedValue([]);

    await render(
      <Provider store={makeStore()}>
        <NextIntlClientProvider locale="vi" messages={messages}>
          <DiscoveryFeedView />
        </NextIntlClientProvider>
      </Provider>,
    );

    await expect.element(page.getByText('Biết ơn & Trân quý').first()).toBeVisible();
    await expect.element(page.getByText('Dưới 100.000đ')).toBeVisible();
    await expect.element(page.getByText('Săn Deal Quà Tặng Giá Tốt')).toBeVisible();
    await expect.element(page.getByText('Quà Tặng Đang Được Chọn Nhiều Nhất')).toBeVisible();
  });
});
