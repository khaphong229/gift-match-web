/**
 * Sidebar bộ lọc dọc bên trái (300px) cho trang Kho quà tặng (/kho-qua — Figma 10:2875).
 */

'use client';

import { useState } from 'react';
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

const AGE_GROUP_RANK: Record<string, number> = {
  under_18: 0,
  '18_25': 1,
  '26_35': 2,
  '36_45': 3,
  '46_60': 4,
  over_60: 5,
};
const MAX_COLLAPSED_PRODUCT_TYPE_CHIPS = 10;

const sortAgeGroupTags = (items: CatalogTagSummary[]): CatalogTagSummary[] =>
  items.toSorted((a, b) => (AGE_GROUP_RANK[a.slug] ?? 99) - (AGE_GROUP_RANK[b.slug] ?? 99));

const CatalogTagChipGroup = (props: {
  title: string;
  items: CatalogTagSummary[];
  selectedSlug?: string;
  legacyTagSlug?: string;
  collapsibleLimit?: number;
  onSelect: (slug?: string) => void;
}) => {
  const [expanded, setExpanded] = useState(false);

  if (props.items.length === 0) {
    return null;
  }

  const effectiveSelected =
    props.selectedSlug ??
    (props.legacyTagSlug && props.items.some((item) => item.slug === props.legacyTagSlug)
      ? props.legacyTagSlug
      : undefined);

  const shouldCollapse =
    typeof props.collapsibleLimit === 'number' &&
    props.items.length > props.collapsibleLimit &&
    !expanded;

  const visibleItems = shouldCollapse
    ? [
        ...props.items.slice(0, props.collapsibleLimit),
        ...props.items
          .slice(props.collapsibleLimit)
          .filter((item) => item.slug === effectiveSelected),
      ]
    : props.items;
  const hiddenCount = Math.max(0, props.items.length - visibleItems.length);

  return (
    <div className="flex flex-col gap-2 border-t border-gm-outline pt-3.5">
      <span className="text-xs font-bold text-gm-ink-secondary">{props.title}</span>
      <fieldset aria-label={props.title} className="flex flex-wrap gap-1.5 border-0 p-0">
        <button
          type="button"
          aria-pressed={!effectiveSelected}
          onClick={() => {
            props.onSelect();
          }}
          className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-2.5 text-xs transition-colors ${
            effectiveSelected
              ? 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
              : 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
          }`}
        >
          Tất cả
        </button>
        {visibleItems.map((tag) => {
          const isActive = effectiveSelected === tag.slug;
          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                props.onSelect(isActive ? undefined : tag.slug);
              }}
              className={`inline-flex h-[34px] max-w-full cursor-pointer items-center rounded-full border px-2.5 text-xs transition-colors ${
                isActive
                  ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                  : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
              }`}
            >
              <span className="truncate">{tag.name}</span>
            </button>
          );
        })}
        {typeof props.collapsibleLimit === 'number' &&
          props.items.length > props.collapsibleLimit && (
            <button
              type="button"
              onClick={() => {
                setExpanded((prev) => !prev);
              }}
              className="inline-flex h-[34px] cursor-pointer items-center rounded-full border border-dashed border-gm-outline bg-gm-canvas px-2.5 text-xs font-bold text-gm-primary-ink transition-colors hover:border-gm-primary hover:bg-gm-primary-soft/50"
            >
              {expanded ? 'Thu gọn' : `+${hiddenCount} xem thêm`}
            </button>
          )}
      </fieldset>
    </div>
  );
};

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
  collapsibleOnMobile?: boolean;
  onSearchTextChange: (value: string) => void;
  onSearchSubmit: () => void;
  onFilterChange: (patch: Partial<CatalogFilterParams>) => void;
  onReset: () => void;
}) => {
  const budgetPresets: { id: string; label: string; minPrice?: number; maxPrice?: number }[] = [
    { id: 'all', label: t('budget_all'), minPrice: undefined, maxPrice: undefined },
    { id: '100k', label: t('budget_under_100k'), minPrice: undefined, maxPrice: 100_000 },
    { id: '300k', label: t('budget_under_300k'), minPrice: undefined, maxPrice: 300_000 },
    { id: '500k', label: t('budget_under_500k'), minPrice: undefined, maxPrice: 500_000 },
    { id: '1m', label: t('budget_under_1m'), minPrice: undefined, maxPrice: 1_000_000 },
    { id: '1m-3m', label: t('budget_1m_to_3m'), minPrice: 1_000_000, maxPrice: 3_000_000 },
    { id: 'over-3m', label: t('budget_over_3m'), minPrice: 3_000_000, maxPrice: undefined },
  ];

  const merchantOptions: { value: string; label: string }[] = [
    { value: '', label: t('merchant_all') },
    { value: 'SHOPEE', label: t('merchant_shopee') },
    { value: 'LAZADA', label: t('merchant_lazada') },
    { value: 'WEBSITE', label: t('merchant_website') },
    { value: 'TIKTOK', label: t('merchant_tiktok') },
    { value: 'TIKI', label: t('merchant_tiki') },
  ];

  const sortOptions: SelectOption<ProductSortOption>[] = [
    { value: 'popular', label: t('sort_popular') },
    { value: 'price_asc', label: t('sort_price_asc') },
    { value: 'price_desc', label: t('sort_price_desc') },
    { value: 'rating', label: t('sort_rating') },
    { value: 'newest', label: t('sort_newest') },
  ];

  const recipientTags = props.tags.filter((tag) =>
    ['RELATIONSHIP', 'RECIPIENT'].includes(tag.category.toUpperCase()),
  );
  const ageGroupTags = sortAgeGroupTags(
    props.tags.filter((tag) => tag.category.toUpperCase() === 'AGE_GROUP'),
  );
  const occasionTags = props.tags.filter((tag) => tag.category.toUpperCase() === 'OCCASION');
  const productTypeTags = props.tags.filter((tag) => tag.category.toUpperCase() === 'INTEREST');
  const locationTags = props.tags.filter((tag) => tag.category.toUpperCase() === 'LOCATION');

  const activeFilterCount = [
    props.filters.q,
    props.filters.minPrice,
    props.filters.maxPrice,
    props.filters.meaning,
    props.filters.tag,
    props.filters.recipient,
    props.filters.ageGroup,
    props.filters.occasion,
    props.filters.productType,
    props.filters.location,
    props.filters.merchantSource,
  ].filter(Boolean).length;

  const advancedFilterCount = [
    props.filters.merchantSource,
    props.filters.meaning,
    props.filters.tag,
    props.filters.recipient,
    props.filters.ageGroup,
    props.filters.occasion,
    props.filters.productType,
    props.filters.location,
  ].filter(Boolean).length;

  const [mobileAdvancedOpen, setMobileAdvancedOpen] = useState(() => advancedFilterCount > 0);
  const showAdvancedGroups = !props.collapsibleOnMobile || mobileAdvancedOpen;
  const advancedToggleLabel = mobileAdvancedOpen
    ? 'Thu gọn tiêu chí lọc'
    : `Thêm tiêu chí lọc (Sàn, Ý nghĩa, Khu vực...)${advancedFilterCount > 0 ? ` · ${advancedFilterCount}` : ''}`;

  const handleGroupTagChange = (
    key: 'recipient' | 'ageGroup' | 'occasion' | 'productType' | 'location',
    nextSlug: string | undefined,
  ) => {
    const patch: Partial<CatalogFilterParams> = { [key]: nextSlug };
    if (props.filters.tag) {
      patch.tag = undefined;
    }
    props.onFilterChange(patch);
  };

  return (
    <aside
      aria-label={t('filter_section_aria')}
      className="flex w-full shrink-0 flex-col rounded-[24px] border border-gm-outline bg-white lg:sticky lg:top-24 lg:max-h-[min(calc(100dvh-7.5rem),78rem)] lg:w-[300px] lg:overflow-hidden"
    >
      {/* Header & tìm kiếm ghim cố định phía trên để luôn thấy số kết quả và nút Xóa lọc khi cuộn */}
      <div className="flex shrink-0 flex-col gap-3.5 border-b border-gm-outline px-5 pt-5 pb-4">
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
              className="w-full bg-transparent text-base font-medium text-gm-ink placeholder-gm-ink-muted outline-none lg:text-xs"
            />
            {props.searchText.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  props.onSearchTextChange('');
                  props.onFilterChange({ q: undefined });
                }}
                aria-label={t('clear_search_aria')}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gm-ink-muted hover:bg-gm-surface-muted hover:text-gm-ink"
              >
                <CloseIcon size={14} />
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
      </div>

      {/* Thân bộ lọc cuộn độc lập trên desktop để cân bằng chiều cao với lưới 3 hàng sản phẩm */}
      <div
        data-testid="catalog-filter-scroll-body"
        className="notification-settings-scrollbar flex flex-col gap-4 px-5 pt-4 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
      >
        {/* Sắp xếp */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="catalog-sort-select" className="text-xs font-bold text-gm-ink-secondary">
            Sắp xếp
          </label>
          <Select
            id="catalog-sort-select"
            ariaLabel={t('sort_aria')}
            fullWidth
            size="md"
            tone="surface"
            value={props.filters.sort ?? 'popular'}
            options={sortOptions}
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
              const isActive =
                (props.filters.minPrice ?? undefined) === preset.minPrice &&
                (props.filters.maxPrice ?? undefined) === preset.maxPrice;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    props.onFilterChange({
                      minPrice: preset.minPrice,
                      maxPrice: preset.maxPrice,
                    });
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

        {props.collapsibleOnMobile && (
          <button
            type="button"
            aria-expanded={mobileAdvancedOpen}
            onClick={() => {
              setMobileAdvancedOpen((prev) => !prev);
            }}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-gm-outline bg-gm-canvas px-4 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary hover:text-gm-primary-ink lg:hidden"
          >
            <span>{advancedToggleLabel}</span>
          </button>
        )}

        <div
          className={
            showAdvancedGroups ? 'flex flex-col gap-4' : 'hidden lg:flex lg:flex-col lg:gap-4'
          }
        >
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
              <fieldset
                aria-label="Ý nghĩa món quà"
                className="flex flex-wrap gap-1.5 border-0 p-0"
              >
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

          {/* 4 nhóm tiêu chí tách biệt: Đối tượng, Độ tuổi, Mục đích & Dịp tặng, Loại sản phẩm */}
          <CatalogTagChipGroup
            title="Đối tượng nhận quà"
            items={recipientTags}
            selectedSlug={props.filters.recipient}
            legacyTagSlug={props.filters.tag}
            onSelect={(slug) => {
              handleGroupTagChange('recipient', slug);
            }}
          />

          <CatalogTagChipGroup
            title="Độ tuổi"
            items={ageGroupTags}
            selectedSlug={props.filters.ageGroup}
            legacyTagSlug={props.filters.tag}
            onSelect={(slug) => {
              handleGroupTagChange('ageGroup', slug);
            }}
          />

          <CatalogTagChipGroup
            title="Mục đích & Dịp tặng"
            items={occasionTags}
            selectedSlug={props.filters.occasion}
            legacyTagSlug={props.filters.tag}
            onSelect={(slug) => {
              handleGroupTagChange('occasion', slug);
            }}
          />

          <CatalogTagChipGroup
            title="Loại sản phẩm"
            items={productTypeTags}
            selectedSlug={props.filters.productType}
            legacyTagSlug={props.filters.tag}
            collapsibleLimit={MAX_COLLAPSED_PRODUCT_TYPE_CHIPS}
            onSelect={(slug) => {
              handleGroupTagChange('productType', slug);
            }}
          />

          <CatalogTagChipGroup
            title="Khu vực & Địa điểm"
            items={locationTags}
            selectedSlug={props.filters.location}
            legacyTagSlug={props.filters.tag}
            collapsibleLimit={6}
            onSelect={(slug) => {
              handleGroupTagChange('location', slug);
            }}
          />
        </div>
      </div>
    </aside>
  );
};
