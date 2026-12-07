/**
 * Sidebar bộ lọc dọc bên trái (300px) cho trang Kho quà tặng (/kho-qua — Figma 10:2875).
 */

'use client';

import { CloseIcon, SearchIcon } from '@/components/icons';
import type {
  CatalogFilterParams,
  CatalogMeaningSummary,
  CatalogTagSummary,
  ProductSortOption,
} from '../types';
import { createCatalogTranslator } from '../utils/catalogText';

const t = createCatalogTranslator('Catalog');

const parseSortOption = (raw: string): ProductSortOption => {
  if (raw === 'price_asc' || raw === 'price_desc' || raw === 'rating' || raw === 'newest') {
    return raw;
  }
  return 'popular';
};

/**
 * Hiển thị cột bộ lọc dọc bên trái chuẩn Figma 10:2875 gồm tìm kiếm, sắp xếp, ngân sách, sàn TMĐT và ý nghĩa món quà.
 *
 * @param props - Bộ lọc hiện tại, danh sách Tag/Ý nghĩa, tổng số sản phẩm và các callback lọc.
 * @returns Sidebar bộ lọc Kho quà tặng chuẩn Warm-Cream & Coral.
 */
export const CatalogFilterBar = (props: {
  filters: CatalogFilterParams;
  searchText: string;
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  totalCount: number;
  onSearchTextChange: (value: string) => void;
  onSearchSubmit: () => void;
  onFilterChange: (patch: Partial<CatalogFilterParams>) => void;
  onReset: () => void;
}) => {
  const budgetPresets: { id: string; label: string; maxPrice?: number }[] = [
    { id: 'all', label: t('budget_all'), maxPrice: undefined },
    { id: '100k', label: t('budget_under_100k'), maxPrice: 100_000 },
    { id: '300k', label: t('budget_under_300k'), maxPrice: 300_000 },
    { id: '500k', label: t('budget_under_500k'), maxPrice: 500_000 },
    { id: '1m', label: t('budget_under_1m'), maxPrice: 1_000_000 },
  ];

  const merchantOptions: { value: string; label: string }[] = [
    { value: '', label: t('merchant_all') },
    { value: 'SHOPEE', label: t('merchant_shopee') },
    { value: 'TIKTOK', label: t('merchant_tiktok') },
    { value: 'LAZADA', label: t('merchant_lazada') },
  ];

  const sortOptions: { value: ProductSortOption; label: string }[] = [
    { value: 'popular', label: t('sort_popular') },
    { value: 'price_asc', label: t('sort_price_asc') },
    { value: 'price_desc', label: t('sort_price_desc') },
    { value: 'rating', label: t('sort_rating') },
    { value: 'newest', label: t('sort_newest') },
  ];

  const activeFilterCount = [
    props.filters.q,
    props.filters.maxPrice,
    props.filters.meaning,
    props.filters.tag,
    props.filters.merchantSource,
  ].filter(Boolean).length;

  return (
    <aside
      aria-label={t('filter_section_aria')}
      className="flex w-full shrink-0 flex-col gap-4 rounded-[24px] border border-gm-outline bg-white p-5 lg:sticky lg:top-24 lg:w-[300px]"
    >
      {/* Header cột lọc */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-extrabold text-gm-ink">Bộ lọc</h2>
          <span className="text-xs font-medium text-gm-ink-muted">
            {props.totalCount} sản phẩm phù hợp
          </span>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={props.onReset}
            className="cursor-pointer text-xs font-bold text-gm-primary-ink hover:underline"
          >
            {t('reset_filters', { count: activeFilterCount })}
          </button>
        )}
      </div>

      {/* Form tìm kiếm dọc chuẩn Figma */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          props.onSearchSubmit();
        }}
        className="flex flex-col gap-2.5"
      >
        <div className="flex h-[42px] items-center gap-2 rounded-full border border-gm-outline bg-gm-canvas px-3.5 transition-colors focus-within:border-gm-primary focus-within:bg-white">
          <SearchIcon size={16} className="shrink-0 text-gm-ink-muted" />
          <input
            type="text"
            value={props.searchText}
            onChange={(e) => {
              props.onSearchTextChange(e.target.value);
            }}
            placeholder="Tìm quà theo tên, sở thích..."
            className="w-full bg-transparent text-xs font-medium text-gm-ink placeholder-gm-ink-muted outline-none"
          />
          {props.searchText.length > 0 && (
            <button
              type="button"
              onClick={() => {
                props.onSearchTextChange('');
                props.onFilterChange({ q: undefined });
              }}
              aria-label={t('clear_search_aria')}
              className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-gm-ink-muted hover:bg-gm-surface-muted hover:text-gm-ink"
            >
              <CloseIcon size={12} />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="h-9 w-full cursor-pointer rounded-full bg-gm-primary px-3.5 text-xs font-bold text-white transition-colors hover:bg-gm-primary-hover"
        >
          {t('search_button')}
        </button>
      </form>

      {/* Sắp xếp */}
      <div className="flex flex-col gap-1.5 border-t border-gm-outline pt-3.5">
        <label htmlFor="catalog-sort-select" className="text-xs font-bold text-gm-ink-secondary">
          Sắp xếp
        </label>
        <select
          id="catalog-sort-select"
          aria-label={t('sort_aria')}
          value={props.filters.sort ?? 'popular'}
          onChange={(e) => {
            props.onFilterChange({ sort: parseSortOption(e.target.value) });
          }}
          className="h-10 w-full cursor-pointer rounded-xl border border-gm-outline bg-gm-canvas px-3 text-xs font-bold text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Ngân sách */}
      <div className="flex flex-col gap-2 border-t border-gm-outline pt-3.5">
        <span className="text-xs font-bold text-gm-ink-secondary">Ngân sách</span>
        <div className="flex flex-wrap gap-1.5">
          {budgetPresets.map((preset) => {
            const isActive = (props.filters.maxPrice ?? undefined) === preset.maxPrice;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  props.onFilterChange({ maxPrice: preset.maxPrice });
                }}
                className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-3 text-xs transition-colors ${
                  isActive
                    ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                    : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sàn TMĐT */}
      <div className="flex flex-col gap-2 border-t border-gm-outline pt-3.5">
        <span className="text-xs font-bold text-gm-ink-secondary">Sàn TMĐT</span>
        <div className="flex flex-wrap gap-1.5">
          {merchantOptions.map((merchant) => {
            const isActive = (props.filters.merchantSource ?? '') === merchant.value;
            return (
              <button
                key={merchant.value || 'all'}
                type="button"
                onClick={() => {
                  props.onFilterChange({ merchantSource: merchant.value || undefined });
                }}
                className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-3 text-xs transition-colors ${
                  isActive
                    ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                    : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                }`}
              >
                {merchant.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ý nghĩa món quà */}
      {props.meanings.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-gm-outline pt-3.5">
          <span className="text-xs font-bold text-gm-ink-secondary">Ý nghĩa món quà</span>
          <div className="flex flex-wrap gap-1.5">
            {props.meanings.map((meaning) => {
              const isActive = props.filters.meaning === meaning.slug;
              return (
                <button
                  key={meaning.id}
                  type="button"
                  onClick={() => {
                    props.onFilterChange({ meaning: isActive ? undefined : meaning.slug });
                  }}
                  className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-3 text-xs transition-colors ${
                    isActive
                      ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                      : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                  }`}
                >
                  {meaning.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Chủ đề / Dịp tặng (tương thích URL query từ Quà theo dịp lễ) */}
      {props.tags.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-gm-outline pt-3.5">
          <label htmlFor="catalog-tag-select" className="text-xs font-bold text-gm-ink-secondary">
            Chủ đề &amp; Dịp tặng
          </label>
          <select
            id="catalog-tag-select"
            aria-label={t('tag_filter_aria')}
            value={props.filters.tag ?? ''}
            onChange={(e) => {
              props.onFilterChange({ tag: e.target.value || undefined });
            }}
            className="h-10 w-full cursor-pointer rounded-xl border border-gm-outline bg-gm-canvas px-3 text-xs font-bold text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
          >
            <option value="">{t('tag_all')}</option>
            {props.tags.map((tag) => (
              <option key={tag.id} value={tag.slug}>
                {tag.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </aside>
  );
};
