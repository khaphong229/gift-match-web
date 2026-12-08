/**
 * Browser UI test cho màn hình Admin Quản lý sản phẩm & Quà (/admin/products — Figma 17:1004).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { axiosClient } from '@/libs/AxiosClient';
import { catalogApi } from '../../services/catalogApi';
import { AdminCatalogWorkspace } from './AdminCatalogWorkspace';

describe(AdminCatalogWorkspace, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders product table, merchant filter pills and opens affiliate sync modal', async () => {
    const listProductsSpy = vi.spyOn(catalogApi, 'listAdminProducts').mockResolvedValue([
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
    expect(listProductsSpy).toHaveBeenCalledWith({ limit: 100 });

    await page.getByRole('button', { name: 'Đồng bộ Affiliate' }).click();
    await expect.element(page.getByText('Kết nối dữ liệu Affiliate qua API')).toBeVisible();
  });

  it('clamps oversized admin product limit to 100 and strips sku on product update', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({ data: [] });
    const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValue({
      data: {
        id: 201,
        sku: 'GM-ADM-201',
        name: 'Khăn Lụa Mới',
        slug: 'khan-lua-moi',
        price: 550_000,
        affiliateUrl: 'https://shopee.vn/khan-lua',
        merchantSource: 'SHOPEE',
        customMeaningText: 'Ấm áp',
        status: 'ACTIVE',
      },
    });

    await catalogApi.listAdminProducts({ limit: 200 });
    expect(getSpy).toHaveBeenCalledWith('/admin/products', { params: { limit: 100 } });

    const payloadWithExtraSku = {
      name: 'Khăn Lụa Mới',
      price: 550_000,
      status: 'ACTIVE' as const,
      sku: 'GM-ADM-201',
    };
    await catalogApi.updateProduct(201, payloadWithExtraSku);

    expect(patchSpy).toHaveBeenCalledWith('/admin/products/201', {
      name: 'Khăn Lụa Mới',
      price: 550_000,
      status: 'ACTIVE',
    });
  });
});
