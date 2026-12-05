/**
 * Component HomeTrendingGifts: Bảng danh sách gợi ý quà tặng thịnh hành trên /trang-chu.
 *
 * Kết nối trực tiếp tới SVC-2 (GET /api/v1/products?sort=popular) với fallback an toàn khi offline.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { ProductCard } from '@/components/ui';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogProductItem } from '@/features/catalog/types';
import {
  computeDiscountPercent,
  formatMerchantDisplayName,
} from '@/features/catalog/utils/catalogHelpers';

type GiftFilterCategory = 'all' | 'family' | 'lover' | 'friends' | 'colleague';

type HomeGiftCardItem = {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  imageUrl?: string;
  matchScore?: number;
  meaningQuote?: string;
  merchantName: string;
  deliveryBadge?: string;
  recipientName?: string;
  category: Exclude<GiftFilterCategory, 'all'>;
  bgIndex: number;
};

const FALLBACK_GIFTS: HomeGiftCardItem[] = [
  {
    id: '101',
    title: 'Hộp Quà Trà Hoa Thảo Mộc Tự Nhiên & Mật Ong Rừng Cao Cấp',
    price: 345_000,
    originalPrice: 420_000,
    discountPercent: 18,
    matchScore: 9.8,
    meaningQuote: '“Thanh lọc cơ thể, gửi gắm lời chúc bình an và sức khỏe dồi dào.”',
    merchantName: 'Shopee Mall',
    deliveryBadge: 'Freeship Xtra',
    recipientName: 'Mẹ yêu',
    category: 'family',
    bgIndex: 0,
  },
  {
    id: '102',
    title: 'Nến Thơm Tinh Dầu Tự Nhiên Gỗ Trầm & Hoa Oải Hương Thư Giãn',
    price: 289_000,
    originalPrice: 350_000,
    discountPercent: 17,
    matchScore: 9.6,
    meaningQuote: '“Ánh sáng ấm áp xua tan căng thẳng sau ngày dài làm việc.”',
    merchantName: 'TikTok Shop',
    deliveryBadge: 'Giao 2h',
    recipientName: 'Người yêu',
    category: 'lover',
    bgIndex: 1,
  },
  {
    id: '103',
    title: 'Bộ Ấm Chén Gốm Sứ Bát Tràng Men Hoả Biến Tinh Xảo',
    price: 680_000,
    originalPrice: 850_000,
    discountPercent: 20,
    matchScore: 9.5,
    meaningQuote: '“Văn hoá thưởng trà tao nhã, biểu tượng của sự gắn kết thâm giao.”',
    merchantName: 'Lazada Mall',
    deliveryBadge: 'Freeship',
    recipientName: 'Gia đình',
    category: 'family',
    bgIndex: 2,
  },
  {
    id: '104',
    title: 'Đèn Ngủ Mặt Trăng 3D Cảm Ứng Đổi 16 Màu Kèm Đế Gỗ',
    price: 215_000,
    originalPrice: 280_000,
    discountPercent: 23,
    matchScore: 9.4,
    meaningQuote: '“Lời chúc giấc ngủ ngon và những giấc mơ ngọt ngào mỗi đêm.”',
    merchantName: 'Shopee Mall',
    deliveryBadge: 'Giao 2h',
    recipientName: 'Bạn thân',
    category: 'friends',
    bgIndex: 3,
  },
];

const inferCategoryFromTags = (
  tagSlugs: string[],
  index: number,
): Exclude<GiftFilterCategory, 'all'> => {
  if (tagSlugs.some((slug) => ['mother', 'father', 'parent', 'gia-dinh'].includes(slug))) {
    return 'family';
  }
  if (tagSlugs.some((slug) => ['partner', 'lover', 'nguoi-yeu'].includes(slug))) {
    return 'lover';
  }
  if (tagSlugs.some((slug) => ['boss', 'colleague', 'do-cong-so', 'but-ky'].includes(slug))) {
    return 'colleague';
  }
  if (tagSlugs.some((slug) => ['friend', 'ban-than'].includes(slug))) {
    return 'friends';
  }
  const rotation: Exclude<GiftFilterCategory, 'all'>[] = [
    'family',
    'lover',
    'friends',
    'colleague',
  ];
  return rotation[index % rotation.length] ?? 'family';
};

const toHomeGiftCardItem = (product: CatalogProductItem, index: number): HomeGiftCardItem => ({
  id: String(product.id),
  title: product.name,
  price: product.price,
  originalPrice: product.originalPrice ?? undefined,
  discountPercent: computeDiscountPercent(product.price, product.originalPrice),
  imageUrl: product.thumbnailUrl,
  meaningQuote: product.customMeaningText ? `“${product.customMeaningText}”` : undefined,
  merchantName: formatMerchantDisplayName(product.merchantSource),
  deliveryBadge: `${product.rating.toFixed(1)} ★ · ${product.clickCount} lượt mua`,
  category: inferCategoryFromTags(product.tagSlugs, index),
  bgIndex: index,
});

/**
 * Hiển thị mục quà tặng thịnh hành trên Trang chủ lấy dữ liệu trực tiếp từ SVC-2.
 *
 * @param props - Thuộc tính style bổ sung.
 * @returns Khu vực gợi ý quà tặng thịnh hành kèm liên kết sang Kho quà & Khám phá.
 */
export const HomeTrendingGifts = (props: { className?: string }) => {
  const [activeCategory, setActiveCategory] = useState<GiftFilterCategory>('all');
  const [giftItems, setGiftItems] = useState<HomeGiftCardItem[]>(FALLBACK_GIFTS);

  useEffect(() => {
    let active = true;
    const loadLiveGifts = async () => {
      try {
        const liveProducts = await catalogApi.listProducts({ sort: 'popular', limit: 8 });
        if (active && liveProducts.length > 0) {
          setGiftItems(liveProducts.map(toHomeGiftCardItem));
        }
      } catch {
        // Giữ dữ liệu fallback khi API Gateway chưa bật
      }
    };
    void loadLiveGifts();
    return () => {
      active = false;
    };
  }, []);

  const categories: { id: GiftFilterCategory; label: string }[] = [
    { id: 'all', label: 'Tất cả gợi ý' },
    { id: 'family', label: 'Cho Cha Mẹ & Gia đình' },
    { id: 'lover', label: 'Người yêu' },
    { id: 'friends', label: 'Bạn thân' },
    { id: 'colleague', label: 'Đồng nghiệp & Sếp' },
  ];

  const filteredGifts =
    activeCategory === 'all'
      ? giftItems.slice(0, 8)
      : giftItems.filter((item) => item.category === activeCategory);

  const displayedGifts = filteredGifts.length > 0 ? filteredGifts : giftItems.slice(0, 4);

  return (
    <section className={`flex flex-col gap-5 ${props.className ?? ''}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-black text-[#23272D] sm:text-2xl">
            Gợi ý quà tặng thịnh hành
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#7D828A] sm:text-sm">
            Đồng bộ trực tiếp từ Kho quà GiftMatch với thông điệp ý nghĩa chuẩn văn hoá Việt.
          </p>
        </div>

        {/* Bộ lọc Danh mục */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-[#EF6B5B] text-white shadow-xs'
                    : 'bg-white text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid danh sách thẻ quà tặng */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {displayedGifts.map((gift) => (
          <ProductCard
            key={gift.id}
            id={gift.id}
            href={`/products/${gift.id}`}
            title={gift.title}
            price={gift.price}
            originalPrice={gift.originalPrice}
            discountPercent={gift.discountPercent}
            imageUrl={gift.imageUrl}
            matchScore={gift.matchScore}
            meaningQuote={gift.meaningQuote}
            merchantName={gift.merchantName}
            deliveryBadge={gift.deliveryBadge}
            recipientName={gift.recipientName}
            bgIndex={gift.bgIndex}
          />
        ))}
      </div>

      {/* Lối tắt sang Khám phá hằng ngày & Toàn bộ Kho quà */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-white px-4 py-2 text-xs font-bold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:bg-[#FDE8E1] hover:text-[#D95D4C]"
        >
          <span>Khám phá hằng ngày</span>
          <ArrowRightIcon size={14} />
        </Link>
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
        >
          <span>Xem toàn bộ Kho quà</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>
    </section>
  );
};
