/**
 * Component MatchingResults: Màn hình "Kết quả gợi ý quà tặng".
 *
 * Áp dụng Phương án A & Kiến trúc 3 Lựa Chọn Tâm Lý Học (The Rule of Three & Goldilocks Choice):
 * 1. Lựa chọn An Toàn & Chu Đáo (The Safe Pick - Risk Aversion, thiết thực, hài lòng 98%)
 * 2. Lựa chọn Độc Lạ & Đột Phá (The Unique Pick - GiGi Khuyên Chọn, Sweet Spot, Peak-End Rule)
 * 3. Lựa chọn Sang Trọng & Tinh Tế (The Premium Pick - Price Anchor, tôn vinh đẳng cấp)
 *
 * Kèm collapsible mở rộng nếu người dùng muốn khám phá thêm danh sách sản phẩm khác.
 */

'use client';

import Image from 'next/image';
import { useState } from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  FilterIcon,
  SparkleIcon,
} from '@/components/icons';
import { ProductCard } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { matchingApi } from '../services/matchingApi';
import {
  setActiveStep,
  setFilterOpen,
  setSelectedProduct,
  toggleWishlistProduct,
} from '../slices/matchingSlice';
import type { GiftProduct } from '../types';
import { MatchingFilterDrawer } from './MatchingFilterDrawer';
import { MatchingProductDetailModal } from './MatchingProductDetailModal';
import { MatchingProgress } from './MatchingProgress';

const RELATIONSHIP_LABEL_MAP: Record<string, string> = {
  mother: 'Mẹ',
  father: 'Bố',
  parent: 'Bố mẹ',
  lover: 'Người yêu',
  friend: 'Bạn bè',
  colleague: 'Đồng nghiệp',
  boss: 'Sếp',
  partner: 'Đối tác',
  child: 'Bé yêu',
  relative: 'Người thân',
  other: 'Khác',
};

export const MatchingResults = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const filteredProducts = useAppSelector((state) => state.matching.filteredProducts);
  const sessionId = useAppSelector((state) => state.matching.sessionId);
  const selectedProduct = useAppSelector((state) => state.matching.selectedProduct);

  const [showMore, setShowMore] = useState(false);

  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    const target = filteredProducts.find((p) => p.id === productId);
    dispatch(toggleWishlistProduct(productId));
    void matchingApi.toggleWishlist(productId, !currentWishlisted, {
      productName: target?.title,
      price: target?.price,
      sessionId: sessionId ?? undefined,
      recipientId: criteria.recipientId ?? 1,
      matchScore: target?.matchScore,
    });
  };

  const handleSelectProduct = (product: GiftProduct) => {
    dispatch(setSelectedProduct(product));
  };

  const handleEditInfo = () => {
    dispatch(setActiveStep('wizard'));
  };

  // Label quan hệ thân thiện
  const relationshipLabel = RELATIONSHIP_LABEL_MAP[criteria.relationship] ?? 'Người thân';

  // Sắp xếp sản phẩm theo điểm phù hợp để phân bổ vào 3 vai trò tâm lý học
  const sorted = [...filteredProducts].toSorted((a, b) => b.matchScore - a.matchScore);
  const [heroProduct] = sorted;

  if (!heroProduct) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-base font-bold text-[#23272D]">
          Chưa tìm thấy món quà phù hợp với bộ lọc hiện tại.
        </p>
        <button
          type="button"
          onClick={handleEditInfo}
          className="cursor-pointer rounded-full bg-[#EF6B5B] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#D95D4C]"
        >
          Quay lại chỉnh sửa câu trả lời
        </button>
      </div>
    );
  }

  const safeProduct: GiftProduct = sorted[1] ?? heroProduct;
  const premiumProduct: GiftProduct = sorted[2] ?? sorted[1] ?? heroProduct;

  const recipientDisplay = criteria.recipientName || relationshipLabel;

  const psychologicalChoices = [
    {
      role: 'safe' as const,
      badgeLabel: 'Lựa chọn thiết thực',
      badgeClass: 'bg-gm-surface-muted text-gm-ink-secondary border-transparent',
      titlePrefix: 'An Toàn & Chu Đáo',
      psychologyStrategy: 'Dễ dùng mỗi ngày · Vừa ngân sách',
      psychologyReason: /cô|thầy|giáo viên|sếp|đối tác/iu.test(recipientDisplay)
        ? `Thiết kế thanh lịch, dễ sử dụng và giữ sự chỉn chu để ${recipientDisplay} luôn thấy thoải mái khi đón nhận.`
        : `Thiết thực, dễ dùng trong đời sống hằng ngày và vừa vặn ngân sách để ${recipientDisplay} dùng được ngay.`,
      product: safeProduct,
      isHero: false,
    },
    {
      role: 'unique' as const,
      badgeLabel: 'GiGi khuyên chọn',
      badgeClass: 'bg-gm-primary text-white border-transparent',
      titlePrefix: 'Độc Lạ & Bất Ngờ',
      psychologyStrategy: 'Cân bằng giữa bất ngờ và tinh tế',
      psychologyReason: /cô|thầy|giáo viên|sếp|đối tác/iu.test(recipientDisplay)
        ? `Món quà mang nét riêng, trang trọng và sâu sắc — đủ tinh tế để lưu lại kỷ niệm đáng nhớ với ${recipientDisplay}.`
        : `Món quà giàu dấu ấn cá nhân và tạo cảm giác bất ngờ nhẹ nhàng để ${recipientDisplay} nhớ mãi khoảnh khắc mở quà.`,
      product: heroProduct,
      isHero: true,
    },
    {
      role: 'premium' as const,
      badgeLabel: 'Trang trọng & tinh tế',
      badgeClass: 'bg-gm-surface-muted text-gm-ink-secondary border-transparent',
      titlePrefix: 'Đẳng Cấp & Nâng Niu',
      psychologyStrategy: 'Chỉn chu & nâng tầm cảm xúc',
      psychologyReason: `Hoàn thiện sắc sảo và chỉn chu hơn về hình thức lẫn chất liệu, thể hiện trọn vẹn sự trân trọng dành cho ${recipientDisplay}.`,
      product: premiumProduct,
      isHero: false,
    },
  ];

  const remainingProducts = sorted.slice(3);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      {/* Top Bar: Nút quay lại & Tiến trình hoàn tất bước 4 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={handleEditInfo}
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full border border-[#ECE6DA] bg-white px-4 py-2 text-sm font-bold text-[#23272D] shadow-xs transition-colors hover:bg-[#FCF9F2]"
        >
          <ArrowLeftIcon size={16} strokeWidth={2.4} />
          <span>Sửa câu trả lời</span>
        </button>

        <MatchingProgress currentStep={4} />
      </div>

      {/* Banner GiGi Vui Vẻ: Tóm tắt 3 phương án */}
      <div className="flex flex-col gap-4 rounded-[28px] border border-[#ECE6DA] bg-[#FDE8E1] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative h-20 w-20 shrink-0 sm:h-22 sm:w-22">
            <Image
              src="/assets/gigi-happy.svg"
              alt="GiGi chúc mừng"
              width={88}
              height={88}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-black text-[#23272D] sm:text-3xl">
              3 gợi ý quà dành riêng cho {criteria.recipientName}
            </h1>
            <p className="text-xs font-bold text-[#23272D]/85 sm:text-sm">
              {relationshipLabel} · {criteria.occasion}{' '}
              {criteria.occasionDate ? ` ${criteria.occasionDate}` : ''} ·{' '}
              {(criteria.budgetMin / 1000).toFixed(0)}K–{(criteria.budgetMax / 1000).toFixed(0)}K ·
              gửi gắm “{criteria.meanings[0] ?? 'Yêu thương'}”
              {criteria.meanings[1] ? ` và “${criteria.meanings[1]}”` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Gợi ý định hướng 3 sắc thái */}
      <p className="rounded-2xl border border-[#ECE6DA] bg-white px-4 py-3 text-xs leading-relaxed text-[#7D828A] sm:text-sm">
        GiGi chọn lọc sẵn <strong className="text-[#23272D]">3 sắc thái quà tặng</strong> để bạn
        nhanh chóng cân nhắc: <span className="font-semibold text-[#15803D]">Thiết thực</span> ·{' '}
        <span className="font-semibold text-[#D95D4C]">Độc lạ (GiGi khuyên chọn)</span> ·{' '}
        <span className="font-semibold text-[#7A5300]">Trang trọng</span>.
      </p>

      {/* Dải Nút Lọc Nhanh (Quick Tags) & Nút Mở Bộ Lọc */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-gm-primary-soft px-4 py-2 text-xs font-bold text-gm-primary-ink">
          {relationshipLabel}
        </span>
        <span className="rounded-full bg-gm-primary-soft px-4 py-2 text-xs font-bold text-gm-primary-ink">
          {criteria.occasion}
        </span>
        <span className="rounded-full bg-gm-primary-soft px-4 py-2 text-xs font-bold text-gm-primary-ink">
          {(criteria.budgetMin / 1000).toFixed(0)}K – {(criteria.budgetMax / 1000).toFixed(0)}K
        </span>
        {criteria.meanings.map((m) => (
          <span
            key={m}
            className="rounded-full bg-gm-primary-soft px-4 py-2 text-xs font-bold text-gm-primary-ink"
          >
            {m}
          </span>
        ))}

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => dispatch(setFilterOpen(true))}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gm-outline bg-gm-surface px-4 py-2 text-xs font-bold text-gm-ink shadow-gm-card-sm transition-colors hover:bg-gm-canvas"
        >
          <FilterIcon size={14} />
          <span>Bộ lọc nâng cao</span>
        </button>
      </div>

      {/* 3 CARD SẢN PHẨM THEO CHIẾN LƯỢC TÂM LÝ HỌC */}
      <section className="flex flex-col gap-5 pt-2">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
          {psychologicalChoices.map((choice) => (
            <div
              key={choice.role}
              className={`flex h-full flex-col rounded-gm-card-lg border border-gm-outline bg-gm-surface transition-shadow duration-200 ${
                choice.isHero
                  ? 'shadow-gm-card-hover'
                  : 'shadow-gm-card-sm hover:shadow-gm-card-hover'
              }`}
            >
              {/* Header tâm lý */}
              <div className="border-b border-gm-outline/70 p-4 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${choice.badgeClass}`}
                  >
                    {choice.badgeLabel}
                  </span>
                  <span className="text-xs font-semibold text-gm-ink-muted">
                    {choice.psychologyStrategy}
                  </span>
                </div>
              </div>

              {/* Thẻ sản phẩm nhúng liền khối (không lồng viền/bóng kép) */}
              <div className="flex flex-1 flex-col px-2 pt-2">
                <ProductCard
                  embedded
                  id={choice.product.id}
                  title={choice.product.title}
                  price={choice.product.price}
                  originalPrice={choice.product.originalPrice}
                  discountPercent={choice.product.discountPercent}
                  matchScore={choice.product.matchScore}
                  meaningQuote={choice.product.meaningQuote}
                  merchantName={choice.product.merchantName}
                  deliveryBadge={choice.product.deliveryBadge}
                  badgeLabel={choice.isHero ? 'Sweet Spot' : choice.product.badgeLabel}
                  bgIndex={choice.product.bgIndex}
                  imageUrl={choice.product.imageUrl}
                  isWishlisted={choice.product.isWishlisted}
                  onSelect={() => {
                    handleSelectProduct(choice.product);
                  }}
                  onToggleWishlist={() => {
                    handleToggleWishlist(choice.product.id, choice.product.isWishlisted);
                  }}
                />
              </div>

              {/* Giải mã tâm lý học vì sao nên chọn món này */}
              <div className="mt-auto p-4 pt-2">
                <div className="rounded-[14px] border border-gm-outline bg-gm-canvas p-3 text-xs leading-relaxed text-gm-ink-secondary">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-gm-ink">
                    <SparkleIcon size={13} className="text-gm-primary" />
                    <span>Lý do tâm lý học:</span>
                  </div>
                  {choice.psychologyReason}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleSelectProduct(choice.product);
                  }}
                  className={`mt-3 flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors ${
                    choice.isHero
                      ? 'bg-gm-primary text-white shadow-gm-card-sm hover:bg-gm-primary-hover'
                      : 'border border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                  }`}
                >
                  <span>Xem chi tiết & Mua</span>
                  <ArrowRightIcon size={14} strokeWidth={2.4} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Xem thêm các lựa chọn mở rộng (Collapsible) */}
      {remainingProducts.length > 0 && (
        <section className="mt-6 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setShowMore(!showMore);
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-6 py-3 text-xs font-bold text-[#23272D] shadow-xs transition-colors hover:bg-[#FCF9F2]"
          >
            <FilterIcon size={14} />
            <span>
              {showMore
                ? 'Thu gọn danh sách mở rộng'
                : `Khám phá thêm ${remainingProducts.length} lựa chọn mở rộng khác`}
            </span>
            <ChevronDownIcon
              size={14}
              className={`transition-transform duration-200 ${showMore ? 'rotate-180' : ''}`}
            />
          </button>

          {showMore && (
            <div className="animate-in fade-in slide-in-from-top-3 w-full pt-4 duration-300">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-[#23272D]">Các lựa chọn mở rộng khác</h3>
                <p className="text-xs text-[#7D828A]">
                  Các sản phẩm thay thế linh hoạt cho nhiều sở thích khác
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {remainingProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    price={product.price}
                    originalPrice={product.originalPrice}
                    discountPercent={product.discountPercent}
                    matchScore={product.matchScore}
                    meaningQuote={product.meaningQuote}
                    merchantName={product.merchantName}
                    deliveryBadge={product.deliveryBadge}
                    badgeLabel={product.badgeLabel}
                    bgIndex={product.bgIndex}
                    imageUrl={product.imageUrl}
                    isWishlisted={product.isWishlisted}
                    onSelect={() => {
                      handleSelectProduct(product);
                    }}
                    onToggleWishlist={() => {
                      handleToggleWishlist(product.id, product.isWishlisted);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Drawer bộ lọc */}
      <MatchingFilterDrawer />

      {/* Modal chi tiết món quà */}
      <MatchingProductDetailModal
        product={selectedProduct}
        onClose={() => dispatch(setSelectedProduct(null))}
        onToggleWishlist={handleToggleWishlist}
      />
    </div>
  );
};
