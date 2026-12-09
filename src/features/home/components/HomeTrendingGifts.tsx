/**
 * Component HomeTrendingGifts: Khu vực Quà tặng xu hướng trên /trang-chu (Figma 10:2614).
 *
 * Kết nối trực tiếp tới SVC-2 (`GET /api/v1/products?sort=popular`) và SVC-1 Wishlist.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ProductCard, toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogProductItem } from '@/features/catalog/types';
import {
  computeDiscountPercent,
  formatMerchantDisplayName,
} from '@/features/catalog/utils/catalogHelpers';

/**
 * Hiển thị hàng 4 sản phẩm Quà tặng xu hướng trên Trang chủ từ SVC-2.
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Khu vực Quà tặng xu hướng khớp thiết kế Figma.
 */
export const HomeTrendingGifts = (props: { className?: string }) => {
  const { user } = useAuth();
  const userId = user?.id ? Number(user.id) : 1;

  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [wishedIds, setWishedIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadTrending = async () => {
      try {
        const [liveProducts, savedIds] = await Promise.all([
          catalogApi.listProducts({ sort: 'popular', limit: 4 }),
          catalogApi.getUserWishedProductIds(userId),
        ]);
        if (active) {
          setProducts(liveProducts.slice(0, 4));
          setWishedIds(savedIds);
        }
      } catch {
        if (active) {
          setProducts([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void loadTrending();
    return () => {
      active = false;
    };
  }, [userId]);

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

  const renderProducts = () => {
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

    if (products.length > 0) {
      return (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, index) => (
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
        <p className="text-sm font-bold text-gm-ink">
          Chưa tải được danh sách sản phẩm từ Kho quà GiftMatch
        </p>
        <p className="mt-1 text-xs font-medium text-gm-ink-muted">
          Bạn có thể xem toàn bộ sản phẩm trực tiếp tại trang Kho quà.
        </p>
      </div>
    );
  };

  return (
    <section className={`flex flex-col gap-4 ${props.className ?? ''}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] leading-[30px] font-bold text-gm-ink">Quà tặng xu hướng</h2>
        <Link
          href="/kho-qua"
          className="inline-flex min-h-9 items-center py-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
        >
          Xem kho quà →
        </Link>
      </div>

      {renderProducts()}
    </section>
  );
};
