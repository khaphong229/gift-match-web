/**
 * Browser UI test cho không gian quản trị 5 Tab AdminCatalogWorkspace (M03, M07, ADM04).
 */

import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import messages from '@/locales/vi.json';
import { catalogApi } from '../../services/catalogApi';
import { AdminCatalogWorkspace } from './AdminCatalogWorkspace';

describe(AdminCatalogWorkspace, () => {
  it('renders five admin navigation tabs and switches to affiliate stats', async () => {
    vi.spyOn(catalogApi, 'listAdminProducts').mockResolvedValue([
      {
        id: 201,
        sku: 'GM-ADM-201',
        name: 'Khăn Lụa Tơ Tằm Bảo Lộc',
        slug: 'khan-lua-bao-loc',
        description: null,
        price: 520_000,
        originalPrice: 650_000,
        thumbnailUrl: '',
        images: [],
        affiliateUrl: 'https://shopee.vn/khan-lua',
        merchantSource: 'SHOPEE',
        externalItemId: null,
        customMeaningText: 'Dịu dàng và ấm áp',
        rating: 4.9,
        reviewCount: 40,
        clickCount: 120,
        status: 'ACTIVE',
        tagSlugs: [],
        meaningSlugs: [],
        tags: [],
        meanings: [],
      },
    ]);
    vi.spyOn(catalogApi, 'listAdminTags').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'listAdminMeanings').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'listAdminCollections').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'getAffiliateStats').mockResolvedValue({
      totalProducts: 458,
      activeProducts: 450,
      totalClicks: 920,
      clicksLast7Days: 84,
      byMerchant: [{ merchantSource: 'SHOPEE', productCount: 300, totalClicks: 600 }],
      bySourceScreen: [{ sourceScreen: 'PRODUCT_DETAIL', totalClicks: 84 }],
      topTrendingProducts: [],
    });

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <AdminCatalogWorkspace />
      </NextIntlClientProvider>,
    );

    await expect.element(page.getByText('GM-ADM-201')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Thống kê Affiliate' })).toBeVisible();
    await page.getByRole('button', { name: 'Thống kê Affiliate' }).click();
    await expect.element(page.getByText('Kết nối dữ liệu Affiliate qua API')).toBeVisible();

    await page.getByRole('button', { name: 'Thống kê Affiliate' }).click();

    await expect.element(page.getByText('Tổng lượt click Affiliate')).toBeVisible();
    await expect.element(page.getByText('920')).toBeVisible();
  });
});
