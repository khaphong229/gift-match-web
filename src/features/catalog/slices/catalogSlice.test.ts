/**
 * Unit test cho Redux Slice catalogSlice (M03 & M07).
 */

import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/libs/AxiosClient';
import { catalogApi } from '../services/catalogApi';
import {
  catalogReducer,
  fetchCatalogProducts,
  resetCatalogFilters,
  setCatalogFilters,
  triggerAffiliateClick,
} from './catalogSlice';

describe('catalogSlice', () => {
  it('updates catalog filter fields', () => {
    const initial = catalogReducer(undefined, { type: 'init' });
    const updated = catalogReducer(
      initial,
      setCatalogFilters({ q: 'trà', maxPrice: 300_000, merchantSource: 'SHOPEE' }),
    );

    expect(updated.filters.q).toBe('trà');
    expect(updated.filters.maxPrice).toBe(300_000);
    expect(updated.filters.merchantSource).toBe('SHOPEE');
  });

  it('resets catalog filter state back to default', () => {
    const seeded = catalogReducer(
      undefined,
      setCatalogFilters({ q: 'trà', maxPrice: 300_000, merchantSource: 'SHOPEE' }),
    );
    const reset = catalogReducer(seeded, resetCatalogFilters());

    expect(reset.filters.q).toBeUndefined();
    expect(reset.filters.maxPrice).toBeUndefined();
    expect(reset.filters.sort).toBe('popular');
  });

  it('stores fetched products when fetchCatalogProducts fulfills', () => {
    const sampleProduct = {
      id: 101,
      sku: 'GM-TEA-101',
      name: 'Bộ quà Trà Thảo Mộc',
      slug: 'bo-qua-tra-thao-moc-gm-tea-101',
      description: null,
      price: 350_000,
      originalPrice: 420_000,
      thumbnailUrl: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574',
      images: [],
      affiliateUrl: 'https://shopee.vn/item-101',
      merchantSource: 'SHOPEE',
      externalItemId: null,
      customMeaningText: 'Chúc bình an',
      rating: 4.9,
      reviewCount: 120,
      clickCount: 25,
      status: 'ACTIVE' as const,
      tagSlugs: ['tra-thao-moc'],
      meaningSlugs: ['suc-khoe'],
      tags: [],
      meanings: [],
    };

    const initial = catalogReducer(undefined, { type: 'init' });
    const fulfilled = catalogReducer(
      initial,
      fetchCatalogProducts.fulfilled([sampleProduct], 'req-1', {}),
    );

    expect(fulfilled.status).toBe('idle');
    expect(fulfilled.products).toHaveLength(1);
    expect(fulfilled.products[0]?.sku).toBe('GM-TEA-101');
  });

  it('preserves errorCode when fetchCatalogProducts rejects', async () => {
    vi.spyOn(catalogApi, 'listProducts').mockRejectedValueOnce(
      new ApiError('Không thể tải', { status: 503, code: 'SERVICE_UNAVAILABLE' }),
    );
    const dispatch = vi.fn<() => void>();
    const getState = vi.fn<() => unknown>();

    const action = await fetchCatalogProducts({})(dispatch, getState, {});
    const nextState = catalogReducer(undefined, action);

    expect(nextState.status).toBe('failed');
    expect(nextState.errorCode).toBe('SERVICE_UNAVAILABLE');
  });

  it('increments clickCount in state when triggerAffiliateClick fulfills', () => {
    const initial = catalogReducer(
      undefined,
      fetchCatalogProducts.fulfilled(
        [
          {
            id: 101,
            sku: 'GM-TEA-101',
            name: 'Trà Thảo Mộc',
            slug: 'tra-thao-moc',
            description: null,
            price: 350_000,
            originalPrice: null,
            thumbnailUrl: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574',
            images: [],
            affiliateUrl: 'https://shopee.vn/item-101',
            merchantSource: 'SHOPEE',
            externalItemId: null,
            customMeaningText: 'Chúc bình an',
            rating: 4.9,
            reviewCount: 12,
            clickCount: 10,
            status: 'ACTIVE',
            tagSlugs: [],
            meaningSlugs: [],
            tags: [],
            meanings: [],
          },
        ],
        'req-1',
        {},
      ),
    );

    const updated = catalogReducer(
      initial,
      triggerAffiliateClick.fulfilled(
        {
          productId: 101,
          sku: 'GM-TEA-101',
          clickCount: 11,
          redirectUrl: 'https://shopee.vn/item-101',
          sourceScreen: 'PRODUCT_DETAIL',
          clickedAt: '2026-11-30T10:00:00.000Z',
        },
        'req-2',
        { productId: 101 },
      ),
    );

    expect(updated.products[0]?.clickCount).toBe(11);
  });
});
