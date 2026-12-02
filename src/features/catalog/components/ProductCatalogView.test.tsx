/**
 * Browser UI test cho màn hình Kho quà tặng ProductCatalogView (M03).
 */

import { NextIntlClientProvider } from 'next-intl';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import messages from '@/locales/vi.json';
import { makeStore } from '@/stores/store';
import { catalogApi } from '../services/catalogApi';
import { ProductCatalogView } from './ProductCatalogView';

describe(ProductCatalogView, () => {
  it('renders product cards and multi-dimensional filter controls', async () => {
    vi.spyOn(catalogApi, 'listProducts').mockResolvedValue([
      {
        id: 101,
        sku: 'GM-TEA-101',
        name: 'Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo',
        slug: 'bo-qua-tra-thao-moc',
        description: 'Mô tả sản phẩm',
        price: 650_000,
        originalPrice: 820_000,
        thumbnailUrl: '',
        images: [],
        affiliateUrl: 'https://shopee.vn/giftmatch-tea-101',
        merchantSource: 'SHOPEE',
        externalItemId: null,
        customMeaningText: 'Chúc người thân luôn bình an và khỏe mạnh',
        rating: 4.9,
        reviewCount: 240,
        clickCount: 88,
        status: 'ACTIVE',
        tagSlugs: ['tra-thao-moc'],
        meaningSlugs: ['suc-khoe'],
        tags: [{ id: 1, name: 'Trà thảo mộc', slug: 'tra-thao-moc', category: 'INTEREST' }],
        meanings: [
          {
            id: 2,
            name: 'Sức khỏe & Dồi dào',
            slug: 'suc-khoe',
            description: 'Chúc sức khỏe',
            defaultQuote: null,
          },
        ],
      },
    ]);
    vi.spyOn(catalogApi, 'listTags').mockResolvedValue([
      { id: 1, name: 'Trà thảo mộc', slug: 'tra-thao-moc', category: 'INTEREST' },
    ]);
    vi.spyOn(catalogApi, 'listMeanings').mockResolvedValue([
      {
        id: 2,
        name: 'Sức khỏe & Dồi dào',
        slug: 'suc-khoe',
        description: 'Chúc sức khỏe',
        defaultQuote: null,
      },
    ]);
    vi.spyOn(catalogApi, 'getUserWishedProductIds').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'getUserRecipients').mockResolvedValue([]);

    await render(
      <Provider store={makeStore()}>
        <NextIntlClientProvider locale="vi" messages={messages}>
          <ProductCatalogView />
        </NextIntlClientProvider>
      </Provider>,
    );

    await expect.element(page.getByText('Kho quà tặng đầy ý nghĩa')).toBeVisible();
    await expect.element(page.getByText('Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo')).toBeVisible();
    await expect.element(page.getByText('Dưới 100K')).toBeVisible();
  });
});
