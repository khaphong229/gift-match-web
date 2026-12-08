/**
 * Browser UI test cho khối HomeDiscoveryCollections gộp trên Trang chủ (/trang-chu — Figma 10:2718).
 */

import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogProductItem } from '@/features/catalog/types';
import { makeStore } from '@/stores/store';
import { HomeDiscoveryCollections } from './HomeDiscoveryCollections';

const createMockProduct = (id: number, name: string, price: number): CatalogProductItem => ({
  id,
  sku: `GM-TEST-${id}`,
  name,
  slug: `san-pham-${id}`,
  description: null,
  price,
  originalPrice: price + 50_000,
  thumbnailUrl: '',
  images: [],
  affiliateUrl: `https://shopee.vn/item-${id}`,
  merchantSource: 'SHOPEE',
  externalItemId: null,
  customMeaningText: 'Chúc bình an và hạnh phúc',
  rating: 4.9,
  reviewCount: 60,
  clickCount: 150,
  status: 'ACTIVE',
  tagSlugs: [],
  meaningSlugs: [],
  tags: [],
  meanings: [],
});

describe(HomeDiscoveryCollections, () => {
  it('renders collection filter tabs and switches between price collections', async () => {
    vi.spyOn(catalogApi, 'getDiscoveryHome').mockResolvedValue({
      todaysMeaning: {
        title: 'Tri ân & Sức khỏe',
        slug: 'tri-an',
        description: 'Gửi lời tri ân sâu sắc',
        quote: 'Món quà nhỏ trao đúng lúc luôn ấm áp.',
        featuredProducts: [],
      },
      featuredDeals: [],
      trendingProducts: [],
      under100kCollection: [createMockProduct(1, 'Nến thơm Lavender mini', 85_000)],
      under500kCollection: [createMockProduct(2, 'Bộ ấm trà gốm Bát Tràng', 390_000)],
      dailyGiftIdeas: [],
      collections: [],
    });
    vi.spyOn(catalogApi, 'getUserWishedProductIds').mockResolvedValue([]);

    await render(
      <Provider store={makeStore()}>
        <HomeDiscoveryCollections />
      </Provider>,
    );

    await expect.element(page.getByText('Khám phá theo bộ sưu tập')).toBeVisible();
    await expect.element(page.getByText('Bộ ấm trà gốm Bát Tràng')).toBeVisible();

    await page.getByRole('tab', { name: 'Dưới 100K' }).click();
    await expect.element(page.getByText('Nến thơm Lavender mini')).toBeVisible();
  });
});
