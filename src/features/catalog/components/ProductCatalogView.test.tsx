/**
 * Browser UI test cho màn hình Kho quà tặng ProductCatalogView (M03).
 */

import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { makeStore } from '@/stores/store';
import { catalogApi } from '../services/catalogApi';
import type { CatalogFilterParams, CatalogMeaningSummary } from '../types';
import { CatalogFilterBar } from './CatalogFilterBar';
import { ProductCatalogView } from './ProductCatalogView';

const SIX_COMPOUND_MEANINGS: CatalogMeaningSummary[] = [
  { id: 1, name: 'Sức khỏe & Dồi dào', slug: 'suc-khoe', description: '', defaultQuote: null },
  { id: 2, name: 'Biết ơn & Trân quý', slug: 'biet-on', description: '', defaultQuote: null },
  { id: 3, name: 'Yêu thương & Gắn kết', slug: 'yeu-thuong', description: '', defaultQuote: null },
  { id: 4, name: 'Bình an & An yên', slug: 'binh-an', description: '', defaultQuote: null },
  {
    id: 5,
    name: 'Thăng tiến & Thành công',
    slug: 'thang-tien',
    description: '',
    defaultQuote: null,
  },
  { id: 6, name: 'Chúc mừng & Khởi sắc', slug: 'chuc-mung', description: '', defaultQuote: null },
];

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
        <ProductCatalogView />
      </Provider>,
    );

    await expect.element(page.getByText('Kho quà GiftMatch')).toBeVisible();
    await expect.element(page.getByText('Bộ lọc')).toBeVisible();
    await expect.element(page.getByText('Bộ quà Trà Thảo Mộc Đông Trùng Hạ Thảo')).toBeVisible();
    await expect.element(page.getByText('Dưới 100K')).toBeVisible();
  });

  it('packs compact meaning filter chips multiple per row inside the 300px sidebar and toggles meaning filter', async () => {
    const onFilterChange = vi.fn<(patch: Partial<CatalogFilterParams>) => void>();

    const { container } = await render(
      <div style={{ width: '300px' }}>
        <CatalogFilterBar
          filters={{ sort: 'popular' }}
          searchText=""
          tags={[{ id: 1, name: 'Giáng sinh', slug: 'giang-sinh', category: 'OCCASION' }]}
          meanings={SIX_COMPOUND_MEANINGS}
          totalCount={90}
          onSearchTextChange={vi.fn<(value: string) => void>()}
          onSearchSubmit={vi.fn<() => void>()}
          onFilterChange={onFilterChange}
          onReset={vi.fn<() => void>()}
        />
      </div>,
    );

    const meaningGroup = container.querySelector('[aria-label="Ý nghĩa món quà"]');
    expect(meaningGroup).not.toBeNull();

    const chips = [...(meaningGroup?.querySelectorAll('button') ?? [])];
    expect(chips).toHaveLength(7);

    const rowTops = new Set(chips.map((chip) => Math.round(chip.getBoundingClientRect().top)));
    expect(rowTops.size).toBeLessThanOrEqual(3);

    const healthButton = page.getByRole('button', { name: 'Sức khỏe' });
    await expect.element(healthButton).toHaveAttribute('title', 'Sức khỏe & Dồi dào');
    await healthButton.click();

    expect(onFilterChange).toHaveBeenCalledWith({ meaning: 'suc-khoe' });
  });

  it('uses custom Select dropdowns instead of native select elements for sort and tag filters', async () => {
    const onFilterChange = vi.fn<(patch: Partial<CatalogFilterParams>) => void>();

    const { container } = await render(
      <div style={{ width: '300px' }}>
        <CatalogFilterBar
          filters={{ sort: 'popular' }}
          searchText=""
          tags={[{ id: 1, name: 'Giáng sinh', slug: 'giang-sinh', category: 'OCCASION' }]}
          meanings={[]}
          totalCount={90}
          onSearchTextChange={vi.fn<(value: string) => void>()}
          onSearchSubmit={vi.fn<() => void>()}
          onFilterChange={onFilterChange}
          onReset={vi.fn<() => void>()}
        />
      </div>,
    );

    expect(container.querySelectorAll('select')).toHaveLength(0);

    await page.getByRole('button', { name: 'Sắp xếp sản phẩm' }).click();
    const lowToHighOption = page.getByRole('button', { name: 'Giá thấp đến cao' });
    await expect.element(lowToHighOption).toBeVisible();
    await lowToHighOption.click();

    expect(onFilterChange).toHaveBeenCalledWith({ sort: 'price_asc' });
  });

  it('separates recipient, age group, occasion and product type tag filters independently', async () => {
    const onFilterChange = vi.fn<(patch: Partial<CatalogFilterParams>) => void>();

    await render(
      <div style={{ width: '300px' }}>
        <CatalogFilterBar
          filters={{ sort: 'popular' }}
          searchText=""
          tags={[
            { id: 1, name: 'Mẹ', slug: 'me', category: 'RELATIONSHIP' },
            { id: 2, name: '26-35 tuổi', slug: '26_35', category: 'AGE_GROUP' },
            { id: 3, name: 'Giáng sinh', slug: 'giang-sinh', category: 'OCCASION' },
            { id: 4, name: 'Trà thảo mộc', slug: 'tra-thao-moc', category: 'INTEREST' },
          ]}
          meanings={[]}
          totalCount={42}
          onSearchTextChange={vi.fn<(value: string) => void>()}
          onSearchSubmit={vi.fn<() => void>()}
          onFilterChange={onFilterChange}
          onReset={vi.fn<() => void>()}
        />
      </div>,
    );

    await page.getByRole('button', { name: 'Mẹ', exact: true }).click();
    await page.getByRole('button', { name: '26-35 tuổi', exact: true }).click();
    await page.getByRole('button', { name: 'Giáng sinh', exact: true }).click();
    await page.getByRole('button', { name: 'Trà thảo mộc', exact: true }).click();

    expect(onFilterChange).toHaveBeenNthCalledWith(1, { recipient: 'me' });
    expect(onFilterChange).toHaveBeenNthCalledWith(2, { ageGroup: '26_35' });
    expect(onFilterChange).toHaveBeenNthCalledWith(3, { occasion: 'giang-sinh' });
    expect(onFilterChange).toHaveBeenNthCalledWith(4, { productType: 'tra-thao-moc' });
  });

  it('keeps header and search pinned above a scrollable desktop filter body', async () => {
    const { container } = await render(
      <div style={{ width: '300px' }}>
        <CatalogFilterBar
          filters={{ sort: 'popular' }}
          searchText=""
          tags={[{ id: 1, name: 'Hà Nội', slug: 'ha-noi', category: 'LOCATION' }]}
          meanings={SIX_COMPOUND_MEANINGS}
          totalCount={90}
          onSearchTextChange={vi.fn<(value: string) => void>()}
          onSearchSubmit={vi.fn<() => void>()}
          onFilterChange={vi.fn<(patch: Partial<CatalogFilterParams>) => void>()}
          onReset={vi.fn<() => void>()}
        />
      </div>,
    );

    const aside = container.querySelector('aside');
    const scrollBody = container.querySelector('[data-testid="catalog-filter-scroll-body"]');

    expect(aside?.className).toContain('lg:overflow-hidden');
    expect(aside?.className).toContain('lg:max-h-[min(calc(100dvh-7.5rem),78rem)]');
    expect(scrollBody?.className).toContain('lg:overflow-y-auto');
    expect(scrollBody?.className).toContain('notification-settings-scrollbar');
    expect(scrollBody?.querySelector('input[type="text"]')).toBeNull();
  });
});
