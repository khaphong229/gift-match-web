/**
 * Màn hình Khám phá Quà tặng Hằng ngày (/discover & /kham-pha — M07).
 *
 * Kết nối thật tới GET /api/v1/discovery/home (SVC-2) gồm đủ 5 phân khu.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon, GigiMascot, SparkleIcon } from '@/components/icons';
import { InlineAlert, ProductCard } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  fetchDiscoveryHome,
  fetchUserCatalogContext,
  saveCatalogWishlistItem,
} from '../slices/catalogSlice';
import type { CatalogProductItem } from '../types';
import { computeDiscountPercent, formatMerchantDisplayName } from '../utils/catalogHelpers';
import { createCatalogTranslator } from '../utils/catalogText';

const t = createCatalogTranslator('Discovery');

type BudgetTabItem = {
  id: string;
  label: string;
  subtitle?: string | null;
  maxPrice?: number | null;
  items: CatalogProductItem[];
};

const DiscoveryGridSection = (props: {
  badge?: string;
  badgeTone?: 'coin' | 'coral';
  title: string;
  subtitle?: string;
  viewAllHref: string;
  viewAllLabel: string;
  items: CatalogProductItem[];
  wishedProductIds: number[];
  columnsClass?: string;
  badgeFormatter?: (product: CatalogProductItem) => string | undefined;
  onToggleWishlist: (product: CatalogProductItem) => void;
}) => {
  if (props.items.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          {props.badge && (
            <span
              className={`inline-block rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                props.badgeTone === 'coin'
                  ? 'bg-[#FDF3D8] text-[#7A5300]'
                  : 'bg-[#FDE8E1] text-[#D95D4C]'
              }`}
            >
              {props.badge}
            </span>
          )}
          <h2 className="mt-1.5 text-2xl font-black text-[#23272D]">{props.title}</h2>
          {props.subtitle && (
            <p className="mt-1 text-sm font-medium text-[#7D828A]">{props.subtitle}</p>
          )}
        </div>
        <Link
          href={props.viewAllHref}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#D95D4C] hover:underline"
        >
          <span>{props.viewAllLabel}</span>
          <ArrowRightIcon size={13} />
        </Link>
      </div>

      <div
        className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${props.columnsClass ?? 'lg:grid-cols-4'}`}
      >
        {props.items.map((product, idx) => (
          <ProductCard
            key={product.id}
            id={String(product.id)}
            href={`/products/${product.id}`}
            title={product.name}
            price={product.price}
            originalPrice={product.originalPrice ?? undefined}
            imageUrl={product.thumbnailUrl}
            discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
            badgeLabel={props.badgeFormatter?.(product)}
            meaningQuote={product.customMeaningText ? `“${product.customMeaningText}”` : undefined}
            merchantName={formatMerchantDisplayName(product.merchantSource)}
            deliveryBadge={`${product.rating.toFixed(1)} ★`}
            isWishlisted={props.wishedProductIds.includes(product.id)}
            onToggleWishlist={() => {
              props.onToggleWishlist(product);
            }}
            bgIndex={idx}
          />
        ))}
      </div>
    </section>
  );
};

/**
 * Hiển thị toàn bộ bảng tin Daily Discovery (M07) đồng bộ bảng màu Warm-Cream & Coral.
 *
 * @returns Màn hình Khám phá hằng ngày có tương tác chuyển tab bộ sưu tập và lưu Wishlist.
 */
export const DiscoveryFeedView = () => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const discoveryHome = useAppSelector((state) => state.catalog.discoveryHome);
  const discoveryStatus = useAppSelector((state) => state.catalog.discoveryStatus);
  const wishedProductIds = useAppSelector((state) => state.catalog.wishedProductIds);
  const errorMessage = useAppSelector((state) => state.catalog.errorMessage);

  const [activeCollectionTab, setActiveCollectionTab] = useState<string>('under100k');
  const [toastText, setToastText] = useState<string | null>(null);

  const userId = user?.id ? Number(user.id) : 1;

  useEffect(() => {
    void dispatch(fetchDiscoveryHome());
    void dispatch(fetchUserCatalogContext(userId));
  }, [dispatch, userId]);

  useEffect(() => {
    const timer = toastText
      ? setTimeout(() => {
          setToastText(null);
        }, 3000)
      : undefined;
    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [toastText]);

  const handleToggleWishlist = async (product: CatalogProductItem) => {
    const result = await dispatch(
      saveCatalogWishlistItem({
        userId,
        productId: product.id,
        productName: product.name,
        price: product.price,
      }),
    );
    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (saveCatalogWishlistItem.fulfilled.match(result)) {
      setToastText(
        result.payload.alreadySaved ? t('wishlist_already_saved') : t('wishlist_saved_success'),
      );
    }
  };

  if (discoveryStatus === 'loading' && !discoveryHome) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-8 lg:px-12">
        <div className="h-[260px] animate-pulse rounded-[28px] bg-white" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((slot) => (
            <div key={slot} className="h-[360px] animate-pulse rounded-[24px] bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (discoveryStatus === 'failed' && !discoveryHome) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-12 sm:px-8">
        <InlineAlert
          variant="error"
          title={t('load_error_title')}
          message={errorMessage ?? t('load_error_desc')}
        />
        <button
          type="button"
          onClick={() => {
            void dispatch(fetchDiscoveryHome());
          }}
          className="w-fit cursor-pointer rounded-full bg-[#EF6B5B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#D95D4C]"
        >
          {t('reload_button')}
        </button>
      </div>
    );
  }

  if (!discoveryHome) {
    return null;
  }

  const customCollections = discoveryHome.collections.filter(
    (col) =>
      col.isActive &&
      col.sectionType !== 'TODAYS_MEANING' &&
      col.sectionType !== 'UNDER_100K' &&
      col.sectionType !== 'UNDER_500K' &&
      col.items.length > 0,
  );

  const collectionTabs: BudgetTabItem[] = [
    {
      id: 'under100k',
      label: t('tab_under_100k'),
      subtitle: t('tab_under_100k_desc'),
      maxPrice: 100_000,
      items: discoveryHome.under100kCollection,
    },
    {
      id: 'under500k',
      label: t('tab_under_500k'),
      subtitle: t('tab_under_500k_desc'),
      maxPrice: 500_000,
      items: discoveryHome.under500kCollection,
    },
    ...customCollections.map((col) => ({
      id: `col-${col.id}`,
      label: col.title,
      subtitle: col.subtitle,
      maxPrice: col.maxPriceFilter,
      items: col.items,
    })),
  ];

  const currentTab =
    collectionTabs.find((tab) => tab.id === activeCollectionTab) ?? collectionTabs[0];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-8 lg:px-12">
      {toastText && (
        <output className="fixed right-5 bottom-22 z-50 rounded-2xl border border-[#ECE6DA] bg-[#23272D] px-4 py-3 text-xs font-bold text-white shadow-xl lg:bottom-6">
          {toastText}
        </output>
      )}

      {/* 1. HERO: Ý nghĩa Quà tặng Hôm nay (Today's Meaning) */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#EF6B5B]/25 bg-gradient-to-br from-[#FDE8E1] via-[#FCF9F2] to-[#FDF3D8] p-6 shadow-xs sm:p-8 lg:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex max-w-2xl flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#EF6B5B] px-3.5 py-1 text-xs font-extrabold text-white shadow-2xs">
              <SparkleIcon size={13} />
              {t('todays_meaning_badge')}
            </span>
            <h1 className="text-3xl font-black tracking-tight text-[#23272D] sm:text-4xl">
              {discoveryHome.todaysMeaning.title}
            </h1>
            <blockquote className="rounded-[18px] border border-[#EF6B5B]/20 bg-white/85 px-4 py-3 text-sm font-bold text-[#D95D4C] italic sm:text-base">
              “{discoveryHome.todaysMeaning.quote}”
            </blockquote>
            <p className="text-sm font-medium text-[#4B5058]">
              {discoveryHome.todaysMeaning.description}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={`/products?meaning=${encodeURIComponent(discoveryHome.todaysMeaning.slug)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#D95D4C] sm:text-sm"
              >
                <span>{t('explore_meaning_cta')}</span>
                <ArrowRightIcon size={15} />
              </Link>
              <Link
                href="/goi-y-qua"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-white px-5 py-2.5 text-xs font-bold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:bg-[#FDE8E1]/50 sm:text-sm"
              >
                <SparkleIcon size={14} className="text-[#EF6B5B]" />
                <span>{t('ask_gigi_cta')}</span>
              </Link>
            </div>
          </div>

          <div className="hidden shrink-0 lg:flex">
            <GigiMascot variant="happy" size={180} />
          </div>
        </div>

        {discoveryHome.todaysMeaning.featuredProducts.length > 0 && (
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {discoveryHome.todaysMeaning.featuredProducts.slice(0, 4).map((product, idx) => (
              <ProductCard
                key={product.id}
                id={String(product.id)}
                href={`/products/${product.id}`}
                title={product.name}
                price={product.price}
                originalPrice={product.originalPrice ?? undefined}
                imageUrl={product.thumbnailUrl}
                discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
                badgeLabel={discoveryHome.todaysMeaning.title}
                meaningQuote={
                  product.customMeaningText ? `“${product.customMeaningText}”` : undefined
                }
                merchantName={formatMerchantDisplayName(product.merchantSource)}
                isWishlisted={wishedProductIds.includes(product.id)}
                onToggleWishlist={() => {
                  void handleToggleWishlist(product);
                }}
                bgIndex={idx}
              />
            ))}
          </div>
        )}
      </section>

      {/* 2. BỘ SƯU TẬP THEO MỨC GIÁ & CHỦ ĐỀ */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-black text-[#23272D]">{t('collections_title')}</h2>
            <p className="mt-1 text-sm font-medium text-[#7D828A]">
              {currentTab?.subtitle ?? t('collections_subtitle')}
            </p>
          </div>
          <Link
            href={currentTab?.maxPrice ? `/products?maxPrice=${currentTab.maxPrice}` : '/products'}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#D95D4C] hover:underline"
          >
            <span>{currentTab?.maxPrice ? t('view_collection_all') : t('view_catalog_all')}</span>
            <ArrowRightIcon size={13} />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {collectionTabs.map((tab) => {
            const active = currentTab?.id === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveCollectionTab(tab.id);
                }}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                  active
                    ? 'bg-[#EF6B5B] text-white shadow-xs'
                    : 'border border-[#ECE6DA] bg-white text-[#4B5058] hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {currentTab && currentTab.items.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {currentTab.items.slice(0, 8).map((product, idx) => (
              <ProductCard
                key={product.id}
                id={String(product.id)}
                href={`/products/${product.id}`}
                title={product.name}
                price={product.price}
                originalPrice={product.originalPrice ?? undefined}
                imageUrl={product.thumbnailUrl}
                discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
                meaningQuote={
                  product.customMeaningText ? `“${product.customMeaningText}”` : undefined
                }
                merchantName={formatMerchantDisplayName(product.merchantSource)}
                deliveryBadge={`${product.rating.toFixed(1)} ★`}
                isWishlisted={wishedProductIds.includes(product.id)}
                onToggleWishlist={() => {
                  void handleToggleWishlist(product);
                }}
                bgIndex={idx}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-[#ECE6DA] bg-white p-8 text-center text-sm font-semibold text-[#7D828A]">
            {t('collection_empty')}
          </div>
        )}
      </section>

      {/* 3. SĂN DEAL QUÀ TẶNG GIÁ TỐT */}
      <DiscoveryGridSection
        badge={t('deals_badge')}
        badgeTone="coin"
        title={t('deals_title')}
        viewAllHref="/products?sort=price_asc"
        viewAllLabel={t('view_catalog_all')}
        items={discoveryHome.featuredDeals.slice(0, 4)}
        wishedProductIds={wishedProductIds}
        onToggleWishlist={(product) => {
          void handleToggleWishlist(product);
        }}
      />

      {/* 4. XU HƯỚNG QUÀ TẶNG ĐANG HOT */}
      <DiscoveryGridSection
        badge={t('trending_badge')}
        badgeTone="coral"
        title={t('trending_title')}
        viewAllHref="/products?sort=popular"
        viewAllLabel={t('view_catalog_all')}
        items={discoveryHome.trendingProducts.slice(0, 4)}
        wishedProductIds={wishedProductIds}
        badgeFormatter={(product) => t('trending_clicks_badge', { count: product.clickCount })}
        onToggleWishlist={(product) => {
          void handleToggleWishlist(product);
        }}
      />

      {/* 5. GỢI Ý QUÀ TẶNG MỖI NGÀY */}
      <DiscoveryGridSection
        title={t('daily_ideas_title')}
        subtitle={t('daily_ideas_subtitle')}
        viewAllHref="/products"
        viewAllLabel={t('view_catalog_all')}
        items={discoveryHome.dailyGiftIdeas.slice(0, 6)}
        wishedProductIds={wishedProductIds}
        columnsClass="lg:grid-cols-3"
        badgeFormatter={(product) => product.meanings[0]?.name}
        onToggleWishlist={(product) => {
          void handleToggleWishlist(product);
        }}
      />
    </div>
  );
};
