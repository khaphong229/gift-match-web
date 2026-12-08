/**
 * Sidebar bộ lọc dọc bên trái (300px) cho trang Kho quà tặng (/kho-qua — Figma 10:2875).
 */

'use client';

import { CloseIcon, SearchIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import { Select } from '@/components/ui';
import type {
  CatalogFilterParams,
  CatalogMeaningSummary,
  CatalogTagSummary,
  ProductSortOption,
} from '../types';
import { createCatalogTranslator } from '../utils/catalogText';

const t = createCatalogTranslator('Catalog');

/**
 * Rút gọn tên ý nghĩa ghép ("Sức khỏe & Dồi dào" -> "Sức khỏe") để các chip lọc xếp gọn nhiều mục trên một hàng trong sidebar 300px.
 *
 * @param rawName - Tên đầy đủ của ý nghĩa món quà từ catalog API.
 * @returns Nhãn ngắn gọn hiển thị trên chip lọc.
 */
const formatCompactMeaningLabel = (rawName: string): string => {
  const trimmed = rawName.trim();
  const [primarySegment] = trimmed.split(/\s*[&/]\s*/u);
  return primarySegment && primarySegment.length > 0 ? primarySegment : trimmed;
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

  const sortOptions: SelectOption<ProductSortOption>[] = [
    { value: 'popular', label: t('sort_popular') },
    { value: 'price_asc', label: t('sort_price_asc') },
    { value: 'price_desc', label: t('sort_price_desc') },
    { value: 'rating', label: t('sort_rating') },
    { value: 'newest', label: t('sort_newest') },
  ];

  const tagOptions: SelectOption<string>[] = [
    { value: '', label: t('tag_all') },
    ...props.tags.map((tag) => ({ value: tag.slug, label: tag.name })),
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
        <Select
          id="catalog-sort-select"
          ariaLabel={t('sort_aria')}
          fullWidth
          tone="canvas"
          value={props.filters.sort ?? 'popular'}
          options={sortOptions}
          className="[&>button]:h-10 [&>button]:text-xs"
          onChange={(nextSort) => {
            props.onFilterChange({ sort: nextSort });
          }}
        />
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
                aria-pressed={isActive}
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
                aria-pressed={isActive}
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
          <fieldset aria-label="Ý nghĩa món quà" className="flex flex-wrap gap-1.5 border-0 p-0">
            <button
              type="button"
              aria-pressed={!props.filters.meaning}
              onClick={() => {
                props.onFilterChange({ meaning: undefined });
              }}
              className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-2.5 text-xs transition-colors ${
                props.filters.meaning
                  ? 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                  : 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
              }`}
            >
              Tất cả
            </button>
            {props.meanings.map((meaning) => {
              const isActive = props.filters.meaning === meaning.slug;
              const compactLabel = formatCompactMeaningLabel(meaning.name);
              return (
                <button
                  key={meaning.id}
                  type="button"
                  aria-pressed={isActive}
                  title={meaning.name}
                  onClick={() => {
                    props.onFilterChange({ meaning: isActive ? undefined : meaning.slug });
                  }}
                  className={`inline-flex h-[34px] max-w-full cursor-pointer items-center rounded-full border px-2.5 text-xs transition-colors ${
                    isActive
                      ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                      : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                  }`}
                >
                  <span className="truncate">{compactLabel}</span>
                </button>
              );
            })}
          </fieldset>
        </div>
      )}

      {/* Chủ đề / Dịp tặng (tương thích URL query từ Quà theo dịp lễ) */}
      {props.tags.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-gm-outline pt-3.5">
          <label htmlFor="catalog-tag-select" className="text-xs font-bold text-gm-ink-secondary">
            Chủ đề &amp; Dịp tặng
          </label>
          <Select
            id="catalog-tag-select"
            ariaLabel={t('tag_filter_aria')}
            fullWidth
            tone="canvas"
            value={props.filters.tag ?? ''}
            options={tagOptions}
            className="[&>button]:h-10 [&>button]:text-xs"
            onChange={(nextTag) => {
              props.onFilterChange({ tag: nextTag || undefined });
            }}
          />
        </div>
      )}
    </aside>
  );
};
