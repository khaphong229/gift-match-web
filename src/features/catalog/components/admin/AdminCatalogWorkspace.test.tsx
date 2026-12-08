/**
 * Browser UI test cho màn hình Admin Quản lý sản phẩm & Quà (/admin/products — Figma 17:1004).
 */

import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { catalogApi } from '../../services/catalogApi';
import { AdminCatalogWorkspace } from './AdminCatalogWorkspace';

describe(AdminCatalogWorkspace, () => {
  it('renders product table, merchant filter pills and opens affiliate sync modal', async () => {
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

    await render(<AdminCatalogWorkspace />);

    await expect.element(page.getByText('Quản lý sản phẩm & Quà')).toBeVisible();
    await expect.element(page.getByText('GM-ADM-201')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Shopee' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Import CSV' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Đồng bộ Affiliate' })).toBeVisible();

    await page.getByRole('button', { name: 'Đồng bộ Affiliate' }).click();
    await expect.element(page.getByText('Kết nối dữ liệu Affiliate qua API')).toBeVisible();
  });
});
