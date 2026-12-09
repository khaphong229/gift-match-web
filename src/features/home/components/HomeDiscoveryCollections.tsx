/**
 * Component HomeDiscoveryCollections: Khối Khám phá theo bộ sưu tập được gộp vào /trang-chu (Figma 10:2718–10:2728).
 *
 * Kết nối trực tiếp tới SVC-2 (`GET /api/v1/discovery/home`) và SVC-1 Wishlist.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ProductCard, toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import { fetchDiscoveryHome } from '@/features/catalog/slices/catalogSlice';
import type { CatalogProductItem, DiscoveryHomeResponse } from '@/features/catalog/types';
import {
  computeDiscountPercent,
  formatMerchantDisplayName,
} from '@/features/catalog/utils/catalogHelpers';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

type CollectionTab = {
  id: string;
  label: string;
  items: CatalogProductItem[];
  viewAllHref: string;
};

const DEFAULT_TODAYS_MEANING_QUOTE =
  '“Món quà nhỏ trao đúng lúc luôn ấm áp hơn những điều xa hoa.”';

const buildCollectionTabs = (data: DiscoveryHomeResponse | null): CollectionTab[] => {
  if (!data) {
    return [];
  }

  const tabs: CollectionTab[] = [
    {
      id: 'under-100k',
      label: 'Dưới 100K',
      items: data.under100kCollection,
      viewAllHref: '/kho-qua?maxPrice=100000',
    },
    {
      id: 'under-500k',
      label: 'Dưới 500K',
      items: data.under500kCollection,
      viewAllHref: '/kho-qua?maxPrice=500000',
    },
  ];

  const usedLabels = new Set(tabs.map((tab) => tab.label.toLowerCase()));

  for (const col of data.collections) {
    if (!col.isActive || col.items.length === 0) {
      continue;
    }
    const cleanTitle = col.title.trim();
    if (!cleanTitle || usedLabels.has(cleanTitle.toLowerCase())) {
      continue;
    }
    if (tabs.length >= 5) {
      break;
    }
    usedLabels.add(cleanTitle.toLowerCase());
    let href = '/kho-qua';
    if (col.meaningSlug) {
      href = `/kho-qua?meaning=${encodeURIComponent(col.meaningSlug)}`;
    } else if (col.maxPriceFilter && col.maxPriceFilter > 0) {
      href = `/kho-qua?maxPrice=${col.maxPriceFilter}`;
    }
    tabs.push({
      id: `collection-${col.id}`,
      label: cleanTitle,
      items: col.items,
      viewAllHref: href,
    });
  }

  if (tabs.length < 3 && data.featuredDeals.length > 0) {
    tabs.push({
      id: 'featured-deals',
      label: 'Tặng người thương',
      items: data.featuredDeals,
      viewAllHref: '/kho-qua?sort=popular',
    });
  }

  if (tabs.length < 4 && data.todaysMeaning.featuredProducts.length > 0) {
    tabs.push({
      id: 'todays-meaning',
      label: data.todaysMeaning.title || 'Sức khỏe & Tri ân',
      items: data.todaysMeaning.featuredProducts,
      viewAllHref: data.todaysMeaning.slug
        ? `/kho-qua?meaning=${encodeURIComponent(data.todaysMeaning.slug)}`
        : '/kho-qua',
    });
  }

  return tabs;
};

const formatMeaningQuote = (rawQuote?: string): string => {
  const trimmed = rawQuote?.trim();
  if (!trimmed) {
    return DEFAULT_TODAYS_MEANING_QUOTE;
  }
  if (trimmed.startsWith('“') || trimmed.startsWith('"')) {
    return trimmed;
  }
  return `“${trimmed}”`;
};

/**
 * Hiển thị section Khám phá theo bộ sưu tập (M07) gộp trực tiếp trên Trang chủ.
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Section bộ sưu tập quà tặng với FilterPill và lưới 4 thẻ sản phẩm.
 */
export const HomeDiscoveryCollections = (props: { className?: string }) => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const userId = user?.id ? Number(user.id) : 1;

  const discoveryHome = useAppSelector((state) => state.catalog.discoveryHome);
  const discoveryStatus = useAppSelector((state) => state.catalog.discoveryStatus);

  const [selectedTabId, setSelectedTabId] = useState<string>('under-500k');
  const [wishedIds, setWishedIds] = useState<number[]>([]);

  useEffect(() => {
    void dispatch(fetchDiscoveryHome());
  }, [dispatch]);

  useEffect(() => {
    let active = true;
    const loadWishedIds = async () => {
      try {
        const savedIds = await catalogApi.getUserWishedProductIds(userId);
        if (active) {
          setWishedIds(savedIds);
        }
      } catch {
        // Bỏ qua lỗi đồng bộ wishlist nền
      }
    };
    void loadWishedIds();
    return () => {
      active = false;
    };
  }, [userId]);

  const isLoading = discoveryStatus === 'loading' && discoveryHome === null;

  const tabs = buildCollectionTabs(discoveryHome);
  const activeTab =
    tabs.find((tab) => tab.id === selectedTabId && tab.items.length > 0) ??
    tabs.find((tab) => tab.items.length > 0) ??
    tabs[0];

  const displayedItems = (activeTab?.items ?? discoveryHome?.dailyGiftIdeas ?? []).slice(0, 4);

  const handleToggleWishlist = async (product: CatalogProductItem) => {
    try {
      const res = await catalogApi.saveProductToWishlist({
        userId,
        productId: product.id,
        productName: product.name,
        price: product.price,
      });
      setWishedIds((prev) => (prev.includes(product.id) ? prev : [...prev, product.id]));
      toast.success(
        res.alreadySaved
          ? 'Món quà này đã nằm trong Danh sách ước của bạn.'
          : 'Đã lưu món quà vào Danh sách ước của bạn.',
      );
    } catch {
      toast.error('Không thể lưu vào Danh sách ước lúc này.');
    }
  };

  return (
    <section id="kham-pha" className={`flex scroll-mt-24 flex-col gap-4 ${props.className ?? ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px] leading-[30px] font-bold text-gm-ink">
          Khám phá theo bộ sưu tập
        </h2>
        {activeTab && (
          <Link
            href={activeTab.viewAllHref}
            className="inline-flex min-h-9 items-center py-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
          >
            Xem thêm bộ sưu tập →
          </Link>
        )}
      </div>

      {tabs.length > 0 && (
        <div
          role="tablist"
          aria-label="Bộ sưu tập quà tặng"
          className="flex flex-wrap items-center gap-2.5"
        >
          {tabs.map((tab) => {
            const isActive = activeTab?.id === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setSelectedTabId(tab.id);
                }}
                className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-3.5 text-xs transition-colors ${
                  isActive
                    ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                    : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {(() => {
        if (isLoading) {
          return (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((slot) => (
                <div
                  key={slot}
                  className="h-[408px] animate-pulse rounded-gm-card border border-gm-outline bg-white/80"
                />
              ))}
            </div>
          );
        }

        if (displayedItems.length > 0) {
          return (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {displayedItems.map((product, index) => (
                <ProductCard
                  key={product.id}
                  id={String(product.id)}
                  href={`/kho-qua/${product.id}`}
                  title={product.name}
                  price={product.price}
                  originalPrice={product.originalPrice ?? undefined}
                  discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
                  imageUrl={product.thumbnailUrl}
                  meaningQuote={product.customMeaningText}
                  merchantName={formatMerchantDisplayName(product.merchantSource)}
                  deliveryBadge={`${product.rating.toFixed(1)} ★`}
                  isWishlisted={wishedIds.includes(product.id)}
                  onToggleWishlist={() => {
                    void handleToggleWishlist(product);
                  }}
                  bgIndex={index}
                />
              ))}
            </div>
          );
        }

        return (
          <div className="rounded-gm-card border border-dashed border-gm-outline bg-white px-6 py-8 text-center">
            <p className="text-sm font-semibold text-gm-ink-muted">
              Bộ sưu tập này đang được cập nhật thêm sản phẩm mới.
            </p>
          </div>
        );
      })()}
    </section>
  );
};

/**
 * Hiển thị thẻ Ý nghĩa hôm nay ở cuối Trang chủ lấy câu chúc từ SVC-2 (`GET /discovery/home`).
 *
 * @returns Thẻ thông điệp Ý nghĩa hôm nay khớp Figma 10:2829.
 */
export const HomeTodaysMeaningBanner = () => {
  const discoveryHome = useAppSelector((state) => state.catalog.discoveryHome);
  const quote = formatMeaningQuote(discoveryHome?.todaysMeaning.quote);

  return (
    <aside className="flex flex-col gap-1.5 rounded-[24px] border border-gm-outline bg-gm-primary-soft px-6 py-5">
      <span className="text-xs font-semibold text-gm-primary-ink">Ý nghĩa hôm nay</span>
      <p className="font-serif text-[13px] leading-5 text-gm-ink italic">{quote}</p>
    </aside>
  );
};
