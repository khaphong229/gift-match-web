/**
 * Component HomeTrendingGifts: Bảng danh sách gợi ý quà tặng thịnh hành.
 *
 * Khớp mục feed gợi ý quà tặng trong V1-Home.html.
 */

'use client';

import { useState } from 'react';
import { ProductCard } from '@/components/ui';

type GiftFilterCategory = 'all' | 'family' | 'lover' | 'friends' | 'colleague';

export const HomeTrendingGifts = (props: { className?: string }) => {
  const [activeCategory, setActiveCategory] = useState<GiftFilterCategory>('all');

  const categories: { id: GiftFilterCategory; label: string }[] = [
    { id: 'all', label: 'Tất cả gợi ý' },
    { id: 'family', label: 'Cho Cha Mẹ & Gia đình' },
    { id: 'lover', label: 'Người yêu' },
    { id: 'friends', label: 'Bạn thân' },
    { id: 'colleague', label: 'Đồng nghiệp & Sếp' },
  ];

  const giftItems = [
    {
      id: 'g-1',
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
      id: 'g-2',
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
      id: 'g-3',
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
      id: 'g-4',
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

  const filteredGifts =
    activeCategory === 'all'
      ? giftItems
      : giftItems.filter((item) => item.category === activeCategory);

  return (
    <section className={`flex flex-col gap-5 ${props.className ?? ''}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-black text-[#23272D] sm:text-2xl">
            Gợi ý quà tặng thịnh hành
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#7D828A] sm:text-sm">
            Được AI tuyển chọn dựa trên đánh giá tích cực và mức độ phù hợp văn hoá tặng quà Việt.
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
        {filteredGifts.map((gift) => (
          <ProductCard
            key={gift.id}
            id={gift.id}
            title={gift.title}
            price={gift.price}
            originalPrice={gift.originalPrice}
            discountPercent={gift.discountPercent}
            matchScore={gift.matchScore}
            meaningQuote={gift.meaningQuote}
            merchantName={gift.merchantName}
            deliveryBadge={gift.deliveryBadge}
            recipientName={gift.recipientName}
            bgIndex={gift.bgIndex}
          />
        ))}
      </div>
    </section>
  );
};
