/**
 * Thanh bộ lọc đa chiều dính (Sticky Filter Bar) cho trang Kho quà tặng (M03).
 */

'use client';

import { CloseIcon, FilterIcon, SearchIcon } from '@/components/icons';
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
 * Hiển thị thanh tìm kiếm và các bộ lọc Ngân sách, Ý nghĩa, Tag, Sàn và Sắp xếp.
 *
 * @param props - Bộ lọc hiện tại, danh sách Tag/Ý nghĩa và hàm cập nhật bộ lọc.
 * @returns Thanh lọc đa chiều chuẩn Warm-Cream & Coral.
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
    <section
      aria-label={t('filter_section_aria')}
      className="sticky top-[84px] z-20 flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white/95 p-4 shadow-xs backdrop-blur-md sm:p-5"
    >
      {/* Hàng 1: Tìm kiếm tức thì + Sắp xếp + Bộ đếm */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            props.onSearchSubmit();
          }}
          className="relative flex flex-1 items-center rounded-full border border-[#ECE6DA] bg-[#FCF9F2] pr-1.5 pl-4 transition-colors focus-within:border-[#EF6B5B] focus-within:bg-white"
        >
          <SearchIcon size={18} className="shrink-0 text-[#7D828A]" />
          <input
            type="text"
            value={props.searchText}
            onChange={(e) => {
              props.onSearchTextChange(e.target.value);
            }}
            placeholder={t('search_placeholder')}
            className="h-11 w-full bg-transparent px-3 text-sm font-medium text-[#23272D] placeholder-[#7D828A] outline-none"
          />
          {props.searchText.length > 0 && (
            <button
              type="button"
              onClick={() => {
                props.onSearchTextChange('');
                props.onFilterChange({ q: undefined });
              }}
              aria-label={t('clear_search_aria')}
              className="mr-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]"
            >
              <CloseIcon size={14} />
            </button>
          )}
          <button
            type="submit"
            className="h-9 shrink-0 cursor-pointer rounded-full bg-[#EF6B5B] px-4 text-xs font-bold text-white transition-colors hover:bg-[#D95D4C]"
          >
            {t('search_button')}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t('tag_filter_aria')}
            value={props.filters.tag ?? ''}
            onChange={(e) => {
              props.onFilterChange({ tag: e.target.value || undefined });
            }}
            className="h-10 cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3.5 text-xs font-bold text-[#23272D] outline-none focus:border-[#EF6B5B]"
          >
            <option value="">{t('tag_all')}</option>
            {props.tags.map((tag) => (
              <option key={tag.id} value={tag.slug}>
                {tag.name}
              </option>
            ))}
          </select>

          <select
            aria-label={t('sort_aria')}
            value={props.filters.sort ?? 'popular'}
            onChange={(e) => {
              props.onFilterChange({ sort: parseSortOption(e.target.value) });
            }}
            className="h-10 cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3.5 text-xs font-bold text-[#23272D] outline-none focus:border-[#EF6B5B]"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={props.onReset}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#EF6B5B]/30 bg-[#FDE8E1] px-3.5 text-xs font-bold text-[#D95D4C] transition-colors hover:bg-[#EF6B5B] hover:text-white"
            >
              <CloseIcon size={13} />
              <span>{t('reset_filters', { count: activeFilterCount })}</span>
            </button>
          )}
        </div>
      </div>

      {/* Hàng 2: Ngân sách + Sàn TMĐT */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE6DA]/80 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-[#7D828A]">
            <FilterIcon size={13} />
            {t('budget_label')}
          </span>
          {budgetPresets.map((preset) => {
            const isActive = (props.filters.maxPrice ?? undefined) === preset.maxPrice;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  props.onFilterChange({ maxPrice: preset.maxPrice });
                }}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-[#EF6B5B] text-white shadow-xs'
                    : 'bg-[#FCF9F2] text-[#4B5058] hover:bg-[#F3EFE6] hover:text-[#23272D]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {merchantOptions.map((merchant) => {
            const isActive = (props.filters.merchantSource ?? '') === merchant.value;
            return (
              <button
                key={merchant.value || 'all'}
                type="button"
                onClick={() => {
                  props.onFilterChange({ merchantSource: merchant.value || undefined });
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                  isActive
                    ? 'border-[#23272D] bg-[#23272D] text-white'
                    : 'border-[#ECE6DA] bg-white text-[#4B5058] hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]'
                }`}
              >
                {merchant.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hàng 3: Ý nghĩa món quà + Tổng số kết quả */}
      {props.meanings.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE6DA]/80 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                props.onFilterChange({ meaning: undefined });
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                props.filters.meaning
                  ? 'bg-[#F3EFE6]/70 text-[#4B5058] hover:bg-[#F3EFE6]'
                  : 'bg-[#FDE8E1] text-[#D95D4C]'
              }`}
            >
              {t('meaning_all')}
            </button>
            {props.meanings.map((meaning) => {
              const isActive = props.filters.meaning === meaning.slug;
              return (
                <button
                  key={meaning.id}
                  type="button"
                  onClick={() => {
                    props.onFilterChange({ meaning: isActive ? undefined : meaning.slug });
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-[#EF6B5B] text-white'
                      : 'bg-[#FDE8E1]/55 text-[#D95D4C] hover:bg-[#FDE8E1]'
                  }`}
                >
                  {meaning.name}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-bold text-[#7D828A]">
            {t('result_count', { count: props.totalCount })}
          </span>
        </div>
      )}
    </section>
  );
};
