/**
 * Màn hình Kho quà tặng đa bộ lọc (/products & /kho-qua — M03).
 *
 * Kết nối thật tới SVC-2 (/products, /products/tags, /products/meanings) và đồng bộ Wishlist từ SVC-1.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon, GigiMascot, SparkleIcon } from '@/components/icons';
import { InlineAlert, ProductCard } from '@/components/ui';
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

/**
 * Giao diện Kho quà tặng tích hợp bộ lọc đa chiều, đồng bộ URL query và lưu Wishlist.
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const userId = user?.id ? Number(user.id) : 1;

  // Đồng bộ URL query ban đầu và tải dữ liệu từ SVC-2 + SVC-1
  useEffect(() => {
    const seededFilters: CatalogFilterParams = {
      q: initialQ.trim() || undefined,
      meaning: initialMeaning,
      tag: initialTag,
      merchantSource: initialMerchant,
      maxPrice: parsedMaxPrice,
      sort: initialSort,
      limit: 60,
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

  useEffect(() => {
    const timer = toastMessage
      ? setTimeout(() => {
          setToastMessage(null);
        }, 3000)
      : undefined;
    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [toastMessage]);

  const applyFilterPatch = (patch: Partial<CatalogFilterParams>) => {
    const nextFilters: CatalogFilterParams = { ...filters, ...patch };
    dispatch(setCatalogFilters(patch));
    void dispatch(fetchCatalogProducts(nextFilters));
  };

  const handleSearchSubmit = () => {
    applyFilterPatch({ q: searchText.trim() || undefined });
  };

  const handleResetFilters = () => {
    const defaultFilters: CatalogFilterParams = { sort: 'popular', limit: 60 };
    setSearchText('');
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
      setToastMessage(
        result.payload.alreadySaved ? t('wishlist_already_saved') : t('wishlist_saved_success'),
      );
    } else {
      setToastMessage(t('wishlist_save_error'));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-8 lg:px-12">
      {/* Banner đầu trang */}
      <section className="flex flex-col justify-between gap-4 rounded-[28px] border border-[#ECE6DA] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
        <div className="flex max-w-2xl flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FDE8E1] px-3 py-1 text-xs font-extrabold text-[#D95D4C]">
            <SparkleIcon size={13} />
            {t('hero_badge')}
          </span>
          <h1 className="text-2xl font-black tracking-tight text-[#23272D] sm:text-3xl">
            {t('hero_title')}
          </h1>
          <p className="text-sm font-medium text-[#7D828A]">{t('hero_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/discover"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-4 py-2.5 text-xs font-bold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:bg-[#FDE8E1] hover:text-[#D95D4C]"
          >
            <span>{t('cta_discover')}</span>
            <ArrowRightIcon size={14} />
          </Link>
          <Link
            href="/goi-y-qua"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
          >
            <SparkleIcon size={14} />
            <span>{t('cta_ai_matching')}</span>
          </Link>
        </div>
      </section>

      {/* Thanh bộ lọc đa chiều dính */}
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

      {toastMessage && (
        <output className="fixed right-5 bottom-22 z-50 rounded-2xl border border-[#ECE6DA] bg-[#23272D] px-4 py-3 text-xs font-bold text-white shadow-xl lg:bottom-6">
          {toastMessage}
        </output>
      )}

      {status === 'failed' && errorMessage && (
        <InlineAlert variant="error" title={t('load_error_title')} message={errorMessage} />
      )}

      {status === 'loading' && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((slot) => (
            <div
              key={slot}
              className="h-[370px] animate-pulse rounded-[24px] border border-[#ECE6DA] bg-white p-4"
            >
              <div className="h-[196px] rounded-[16px] bg-[#F3EFE6]" />
              <div className="mt-4 h-4 w-3/4 rounded bg-[#F3EFE6]" />
              <div className="mt-2 h-10 w-full rounded-xl bg-[#FDE8E1]/50" />
              <div className="mt-4 h-5 w-1/3 rounded bg-[#F3EFE6]" />
            </div>
          ))}
        </div>
      )}

      {status !== 'loading' && products.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[28px] border border-[#ECE6DA] bg-white px-6 py-14 text-center shadow-xs">
          <GigiMascot variant="empty" size={120} />
          <div className="max-w-md space-y-1.5">
            <h2 className="text-xl font-extrabold text-[#23272D]">{t('empty_title')}</h2>
            <p className="text-sm font-medium text-[#7D828A]">{t('empty_description')}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="cursor-pointer rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-5 py-2.5 text-sm font-bold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:bg-[#FDE8E1]"
            >
              {t('empty_reset_button')}
            </button>
            <Link
              href="/goi-y-qua"
              className="inline-flex items-center gap-2 rounded-full bg-[#EF6B5B] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
            >
              <SparkleIcon size={15} />
              <span>{t('empty_ai_button')}</span>
            </Link>
          </div>
        </div>
      )}

      {status !== 'loading' && products.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              id={String(product.id)}
              href={`/products/${product.id}`}
              title={product.name}
              price={product.price}
              originalPrice={product.originalPrice ?? undefined}
              imageUrl={product.thumbnailUrl}
              discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
              badgeLabel={product.meanings[0]?.name}
              meaningQuote={
                product.customMeaningText ? `“${product.customMeaningText}”` : undefined
              }
              merchantName={formatMerchantDisplayName(product.merchantSource)}
              deliveryBadge={`${product.rating.toFixed(1)} ★ · ${product.clickCount} lượt mua`}
              isWishlisted={wishedProductIds.includes(product.id)}
              onToggleWishlist={(id) => {
                void handleToggleWishlist(id);
              }}
              bgIndex={index}
            />
          ))}
        </div>
      )}
    </div>
  );
};
