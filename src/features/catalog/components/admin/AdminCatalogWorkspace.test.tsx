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

  it('renders product table, merchant filter pills with counts and opens affiliate sync modal', async () => {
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
      {
        id: 202,
        sku: 'LAZADA-202',
        name: 'Máy Pha Cà Phê Simplus',
        slug: 'may-pha-ca-phe-simplus',
        description: null,
        price: 411_000,
        originalPrice: 520_000,
        thumbnailUrl: '',
        images: [],
        affiliateUrl: 'https://www.lazada.vn/products/pdp-i202.html',
        merchantSource: 'LAZADA',
        externalItemId: null,
        customMeaningText: 'Tiện ích mỗi sáng',
        rating: 4.8,
        reviewCount: 25,
        clickCount: 90,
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
    await expect.element(page.getByText('LAZADA-202')).toBeVisible();
    expect(listProductsSpy).toHaveBeenCalledWith();

    await page.getByRole('button', { name: 'Lazada (1)' }).click();
    await expect.element(page.getByText('LAZADA-202')).toBeVisible();

    await page.getByRole('button', { name: 'Đồng bộ Affiliate' }).click();
    await expect.element(page.getByText('Kết nối dữ liệu Affiliate qua API')).toBeVisible();
  });

  it('clamps oversized admin product limit to 2000, forwards merchant filter and strips sku on update', async () => {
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

    await catalogApi.listAdminProducts({ limit: 5000, merchantSource: 'shopee' });
    expect(getSpy).toHaveBeenCalledWith('/admin/products', {
      params: { limit: 2000, merchantSource: 'SHOPEE' },
    });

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

  it('displays specific Vietnamese per-field validation messages when creating a product with missing required fields', async () => {
    vi.spyOn(catalogApi, 'listAdminProducts').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'listAdminTags').mockResolvedValue([]);
    vi.spyOn(catalogApi, 'listAdminMeanings').mockResolvedValue([]);

    await render(<AdminCatalogWorkspace />);

    await page.getByRole('button', { name: /Thêm sản phẩm/u }).click();
    await page.getByRole('button', { name: 'Tạo sản phẩm', exact: true }).click();

    await expect.element(page.getByText('Mã SKU cần tối thiểu 2 ký tự.').first()).toBeVisible();
    await expect.element(page.getByText('Tên sản phẩm cần tối thiểu 2 ký tự.')).toBeVisible();
    await expect.element(page.getByText('Đường dẫn Affiliate bắt buộc có.')).toBeVisible();
    await expect
      .element(page.getByText('Thông điệp ý nghĩa món quà là trường bắt buộc.'))
      .toBeVisible();
  });
});
