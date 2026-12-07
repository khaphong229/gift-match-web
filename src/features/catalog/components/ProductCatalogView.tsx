/**
 * Màn hình Kho quà tặng (/kho-qua & /products — M03, Figma 10:2832).
 *
 * Bố cục 2 cột chuẩn Figma: Header tối giản -> Sidebar lọc dọc bên trái (300px) + Lưới 3 cột & Phân trang bên phải.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GigiMascot, SparkleIcon } from '@/components/icons';
import { InlineAlert, ProductCard, toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  fetchCatalogProducts,
  fetchCatalogTaxonomy,
  fetchUserCatalogContext,
  resetCatalogFilters,
  saveCatalogWishlistItem,
  setCatalogFilters,
} from '../slices/catalogSlice';
import type { CatalogFilterParams, ProductSortOption } from '../types';
import { computeDiscountPercent, formatMerchantDisplayName } from '../utils/catalogHelpers';
import { createCatalogTranslator } from '../utils/catalogText';
import { CatalogFilterBar } from './CatalogFilterBar';

const t = createCatalogTranslator('Catalog');

const PAGE_SIZE = 9;

const parseSortParam = (raw: string | null): ProductSortOption => {
  if (
    raw === 'popular' ||
    raw === 'price_asc' ||
    raw === 'price_desc' ||
    raw === 'rating' ||
    raw === 'newest'
  ) {
    return raw;
  }
  return 'popular';
};

const buildPageNumbers = (currentPage: number, totalPages: number): (number | 'ellipsis')[] => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis', currentPage, 'ellipsis', totalPages];
};

const CatalogPaginationBar = (props: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) => {
  const totalPages = Math.max(1, Math.ceil(props.total / props.pageSize));
  const safePage = Math.min(props.page, totalPages);
  const start = props.total === 0 ? 0 : (safePage - 1) * props.pageSize + 1;
  const end = Math.min(props.total, safePage * props.pageSize);
  const pageNumbers = buildPageNumbers(safePage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-gm-outline bg-white px-5 py-3">
      <span className="text-xs font-semibold text-gm-ink-muted">
        Hiển thị {start}–{end} trong {props.total} mục
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => {
            props.onPageChange(Math.max(1, safePage - 1));
          }}
          aria-label="Trang trước"
          className="inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border border-gm-outline bg-gm-canvas px-2 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          ‹
        </button>

        {pageNumbers.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex h-[30px] min-w-[24px] items-center justify-center text-xs font-bold text-gm-ink-muted"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => {
                props.onPageChange(entry);
              }}
              aria-current={entry === safePage ? 'page' : undefined}
              className={`inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border px-2 text-xs font-bold transition-colors ${
                entry === safePage
                  ? 'border-gm-primary bg-gm-primary text-white'
                  : 'border-gm-outline bg-gm-canvas text-gm-ink hover:border-gm-primary'
              }`}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => {
            props.onPageChange(Math.min(totalPages, safePage + 1));
          }}
          aria-label="Trang sau"
          className="inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border border-gm-outline bg-gm-canvas px-2 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          ›
        </button>
      </div>
    </div>
  );
};

/**
 * Giao diện Kho quà tặng tích hợp Sidebar lọc dọc bên trái, lưới sản phẩm 3 cột và phân trang chuẩn Figma 10:2832.
 *
 * @param props - Các tham số bộ lọc khởi đầu từ URL searchParams.
 * @returns Màn hình Kho quà tặng hoàn chỉnh chuẩn Warm-Cream & Coral.
 */
export const ProductCatalogView = (props: {
  initialQ?: string;
  initialMeaning?: string;
  initialTag?: string;
  initialMerchant?: string;
  initialMaxPrice?: number;
  initialSort?: string;
}) => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const products = useAppSelector((state) => state.catalog.products);
  const tags = useAppSelector((state) => state.catalog.tags);
  const meanings = useAppSelector((state) => state.catalog.meanings);
  const wishedProductIds = useAppSelector((state) => state.catalog.wishedProductIds);
  const filters = useAppSelector((state) => state.catalog.filters);
  const status = useAppSelector((state) => state.catalog.status);
  const errorMessage = useAppSelector((state) => state.catalog.errorMessage);

  const initialQ = props.initialQ ?? '';
  const { initialMeaning } = props;
  const { initialTag } = props;
  const { initialMerchant } = props;
  const parsedMaxPrice = props.initialMaxPrice;
  const initialSort = parseSortParam(props.initialSort ?? null);

  const [searchText, setSearchText] = useState(initialQ);
  const [currentPage, setCurrentPage] = useState(1);

  const userId = user?.id ? Number(user.id) : 1;

  useEffect(() => {
    const seededFilters: CatalogFilterParams = {
      q: initialQ.trim() || undefined,
      meaning: initialMeaning,
      tag: initialTag,
      merchantSource: initialMerchant,
      maxPrice: parsedMaxPrice,
      sort: initialSort,
      limit: 90,
    };
    dispatch(setCatalogFilters(seededFilters));
    void dispatch(fetchCatalogProducts(seededFilters));
    void dispatch(fetchCatalogTaxonomy());
    void dispatch(fetchUserCatalogContext(userId));
  }, [
    dispatch,
    initialMeaning,
    initialMerchant,
    initialQ,
    initialSort,
    initialTag,
    parsedMaxPrice,
    userId,
  ]);

  const applyFilterPatch = (patch: Partial<CatalogFilterParams>) => {
    const nextFilters: CatalogFilterParams = { ...filters, ...patch };
    setCurrentPage(1);
    dispatch(setCatalogFilters(patch));
    void dispatch(fetchCatalogProducts(nextFilters));
  };

  const handleSearchSubmit = () => {
    applyFilterPatch({ q: searchText.trim() || undefined });
  };

  const handleResetFilters = () => {
    const defaultFilters: CatalogFilterParams = { sort: 'popular', limit: 90 };
    setSearchText('');
    setCurrentPage(1);
    dispatch(resetCatalogFilters());
    void dispatch(fetchCatalogProducts(defaultFilters));
  };

  const handleToggleWishlist = async (productIdStr: string) => {
    const productId = Number(productIdStr);
    const target = products.find((item) => item.id === productId);
    const result = await dispatch(
      saveCatalogWishlistItem({
        userId,
        productId,
        productName: target?.name,
        price: target?.price,
      }),
    );

    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (saveCatalogWishlistItem.fulfilled.match(result)) {
      toast.success(
        result.payload.alreadySaved ? t('wishlist_already_saved') : t('wishlist_saved_success'),
      );
    } else {
      toast.error(t('wishlist_save_error'));
    }
  };

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageProducts = products.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="mx-auto flex w-full max-w-[1328px] flex-col gap-6 px-4 pt-7 pb-12 sm:px-6">
      {/* Header tối giản 1 hàng chuẩn Figma 10:2870 */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-gm-ink sm:text-[28px] sm:leading-9">
          Kho quà GiftMatch
        </h1>
        <Link
          href="/goi-y-qua"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-gm-outline bg-gm-primary-soft px-5 text-sm font-bold text-gm-primary-ink transition-colors hover:border-gm-primary hover:bg-gm-primary hover:text-white"
        >
          <span>Nhờ GiGi chọn quà →</span>
        </Link>
      </header>

      {/* Bố cục 2 cột: Sidebar bộ lọc bên trái + Lưới sản phẩm 3 cột bên phải */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <CatalogFilterBar
          filters={filters}
          searchText={searchText}
          tags={tags}
          meanings={meanings}
          totalCount={products.length}
          onSearchTextChange={setSearchText}
          onSearchSubmit={handleSearchSubmit}
          onFilterChange={applyFilterPatch}
          onReset={handleResetFilters}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {status === 'failed' && errorMessage && (
            <InlineAlert variant="error" title={t('load_error_title')} message={errorMessage} />
          )}

          {status === 'loading' && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((slot) => (
                <div
                  key={slot}
                  className="h-[408px] animate-pulse rounded-gm-card border border-gm-outline bg-white p-4"
                >
                  <div className="h-[196px] rounded-[16px] bg-gm-surface-muted" />
                  <div className="mt-4 h-4 w-3/4 rounded bg-gm-surface-muted" />
                  <div className="mt-2 h-10 w-full rounded-xl bg-gm-primary-soft/50" />
                  <div className="mt-4 h-5 w-1/3 rounded bg-gm-surface-muted" />
                </div>
              ))}
            </div>
          )}

          {status !== 'loading' && products.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-4 rounded-[24px] border border-gm-outline bg-white px-6 py-14 text-center">
              <GigiMascot variant="empty" size={120} />
              <div className="max-w-md space-y-1.5">
                <h2 className="text-xl font-extrabold text-gm-ink">{t('empty_title')}</h2>
                <p className="text-sm font-medium text-gm-ink-muted">{t('empty_description')}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="cursor-pointer rounded-full border border-gm-outline bg-gm-canvas px-5 py-2.5 text-sm font-bold text-gm-ink transition-colors hover:border-gm-primary hover:bg-gm-primary-soft"
                >
                  {t('empty_reset_button')}
                </button>
                <Link
                  href="/goi-y-qua"
                  className="inline-flex items-center gap-2 rounded-full bg-gm-primary px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover"
                >
                  <SparkleIcon size={15} />
                  <span>{t('empty_ai_button')}</span>
                </Link>
              </div>
            </div>
          )}

          {status !== 'loading' && products.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {pageProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    id={String(product.id)}
                    href={`/kho-qua/${product.id}`}
                    title={product.name}
                    price={product.price}
                    originalPrice={product.originalPrice ?? undefined}
                    imageUrl={product.thumbnailUrl}
                    discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
                    meaningQuote={product.customMeaningText}
                    merchantName={formatMerchantDisplayName(product.merchantSource)}
                    deliveryBadge={`${product.rating.toFixed(1)} ★`}
                    isWishlisted={wishedProductIds.includes(product.id)}
                    onToggleWishlist={(id) => {
                      void handleToggleWishlist(id);
                    }}
                    bgIndex={index}
                  />
                ))}
              </div>

              <CatalogPaginationBar
                page={safePage}
                pageSize={PAGE_SIZE}
                total={products.length}
                onPageChange={(nextPage) => {
                  setCurrentPage(nextPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
