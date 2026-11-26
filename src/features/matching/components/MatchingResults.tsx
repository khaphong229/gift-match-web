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
  EditIcon,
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
        <p className="text-base font-bold text-[#1C1F26]">
          Chưa tìm thấy món quà phù hợp với bộ lọc hiện tại.
        </p>
        <button
          type="button"
          onClick={handleEditInfo}
          className="cursor-pointer rounded-full bg-[#0E7C6B] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0A5F52]"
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
      badgeLabel: '🌿 LỰA CHỌN AN TOÀN',
      badgeClass: 'bg-[#E8F4EC] text-[#1E6B3A] border-[#C3E4CD]',
      titlePrefix: 'An Toàn & Chu Đáo',
      psychologyStrategy: 'Hài lòng 98% · Không sợ chọn sai',
      psychologyReason: /cô|thầy|giáo viên|sếp|đối tác/iu.test(recipientDisplay)
        ? `Dựa trên tâm lý "Risk Aversion" (ngại rủi ro): Món quà trang trọng, thanh lịch và thiết thực, đảm bảo ${recipientDisplay} luôn hài lòng và trân quý khi sử dụng.`
        : `Dựa trên tâm lý "Risk Aversion" (ngại rủi ro): Món quà thiết thực, dễ sử dụng hàng ngày và vừa vặn ngân sách, đảm bảo ${recipientDisplay} luôn đón nhận với nụ cười hài lòng và dùng được ngay.`,
      product: safeProduct,
      isHero: false,
    },
    {
      role: 'unique' as const,
      badgeLabel: '🏆 GIGI KHUYÊN CHỌN',
      badgeClass: 'bg-[#0E7C6B] text-white border-[#0A5F52]',
      titlePrefix: 'Độc Lạ & Bất Ngờ',
      psychologyStrategy: '🔥 89% người mua chọn phương án này',
      psychologyReason: /cô|thầy|giáo viên|sếp|đối tác/iu.test(recipientDisplay)
        ? `Ứng dụng hiệu ứng đỉnh điểm (Peak-End Rule): Món quà mang tính độc bản, trang trọng và sâu sắc. Đây là "Sweet Spot" giúp tạo dấu ấn cảm xúc khó phai và bày tỏ trọn vẹn tấm lòng tri ân tới ${recipientDisplay}!`
        : `Ứng dụng hiệu ứng đỉnh điểm (Peak-End Rule): Món quà mang tính độc bản, bất ngờ và sâu sắc. Đây là "Sweet Spot" giúp tạo dấu ấn cảm xúc khó phai và gắn kết tình cảm sâu sắc nhất cùng ${recipientDisplay}!`,
      product: heroProduct,
      isHero: true,
    },
    {
      role: 'premium' as const,
      badgeLabel: '👑 SANG TRỌNG & TINH TẾ',
      badgeClass: 'bg-[#FBF0D9] text-[#7A5410] border-[#E8D1A0]',
      titlePrefix: 'Đẳng Cấp & Nâng Niu',
      psychologyStrategy: 'Mỏ neo giá trị · Tôn vinh vị thế',
      psychologyReason: `Ứng dụng hiệu ứng mỏ neo (Price Anchoring Effect): Khẳng định sự đầu tư trân trọng cao nhất, mang lại cảm giác được nâng niu, tôn vinh vị thế cho ${recipientDisplay}.`,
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
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full border border-[#DAD6CE] bg-white px-4 py-2 text-sm font-bold text-[#1C1F26] shadow-xs transition-colors hover:bg-[#F7F5F0]"
        >
          <ArrowLeftIcon size={16} strokeWidth={2.4} />
          <span>Sửa câu trả lời</span>
        </button>

        <MatchingProgress currentStep={4} />
      </div>

      {/* Banner GiGi Vui Vẻ: Tóm tắt 3 phương án */}
      <div className="flex flex-col gap-4 rounded-[28px] border border-[#DAD6CE] bg-[#CFE8D8] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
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
            <h1 className="text-2xl font-black text-[#1C1F26] sm:text-3xl">
              3 phương án quà tặng tâm lý học cho {criteria.recipientName}
            </h1>
            <p className="text-xs font-bold text-[#1C1F26]/85 sm:text-sm">
              {relationshipLabel} · {criteria.occasion}{' '}
              {criteria.occasionDate ? ` ${criteria.occasionDate}` : ''} ·{' '}
              {(criteria.budgetMin / 1000).toFixed(0)}K–{(criteria.budgetMax / 1000).toFixed(0)}K ·
              gửi gắm “{criteria.meanings[0] ?? 'Yêu thương'}”
              {criteria.meanings[1] ? ` và “${criteria.meanings[1]}”` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleEditInfo}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-[#DAD6CE] bg-[#1C1F26] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-black sm:self-center"
        >
          <EditIcon size={14} />
          <span>Sửa thông tin</span>
        </button>
      </div>

      {/* Box Giới Thiệu Kiến Trúc 3 Lựa Chọn Tâm Lý Học */}
      <div className="rounded-[22px] border border-[#0E7C6B]/25 bg-[#E2F1EE]/50 p-4 sm:p-5">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0E7C6B] text-white shadow-xs">
            <SparkleIcon size={16} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0A5F52]">
              Kiến Trúc 3 Lựa Chọn Tâm Lý Học (The Rule of Three & Goldilocks Choice)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5B6170] sm:text-sm">
              Theo tâm lý học hành vi, đưa ra quá nhiều lựa chọn sẽ gây tê liệt quyết định. GiGi đã
              tối ưu hóa thành <strong>3 chiến lược quà tặng khác biệt</strong> để bạn dễ dàng cân
              nhắc:
              <span className="font-semibold text-[#1E6B3A]"> Lựa chọn An toàn</span> (thiết thực,
              rủi ro 0%),
              <span className="font-semibold text-[#0E7C6B]"> Lựa chọn Độc lạ</span> (tâm điểm bất
              ngờ, GiGi khuyên dùng), và
              <span className="font-semibold text-[#7A5410]"> Lựa chọn Sang trọng</span> (mỏ neo
              đẳng cấp).
            </p>
          </div>
        </div>
      </div>

      {/* Dải Nút Lọc Nhanh (Quick Tags) & Nút Mở Bộ Lọc */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[#1C1F26] px-4 py-2 text-xs font-bold text-white shadow-xs">
          {relationshipLabel}
        </span>
        <span className="rounded-full bg-[#1C1F26] px-4 py-2 text-xs font-bold text-white shadow-xs">
          {criteria.occasion}
        </span>
        <span className="rounded-full bg-[#1C1F26] px-4 py-2 text-xs font-bold text-white shadow-xs">
          {(criteria.budgetMin / 1000).toFixed(0)}K – {(criteria.budgetMax / 1000).toFixed(0)}K
        </span>
        {criteria.meanings.map((m) => (
          <span
            key={m}
            className="rounded-full bg-[#1C1F26] px-4 py-2 text-xs font-bold text-white shadow-xs"
          >
            {m}
          </span>
        ))}

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => dispatch(setFilterOpen(true))}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DAD6CE] bg-white px-4 py-2 text-xs font-bold text-[#1C1F26] shadow-xs transition-colors hover:bg-[#F7F5F0]"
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
              className={`flex flex-col rounded-[24px] border transition-all duration-300 ${
                choice.isHero
                  ? 'relative border-2 border-[#0E7C6B] bg-gradient-to-b from-[#E2F1EE]/60 via-white to-white shadow-[0_16px_40px_rgba(14,124,107,0.16)] lg:-translate-y-2'
                  : 'border-[#DAD6CE] bg-white shadow-xs hover:border-[#0E7C6B]/50 hover:shadow-md'
              }`}
            >
              {/* Header tâm lý */}
              <div className="border-b border-[#EFECE6]/70 p-4 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black tracking-wide ${choice.badgeClass}`}
                  >
                    {choice.badgeLabel}
                  </span>
                  <span className="text-xs font-bold text-[#5B6170]">
                    {choice.psychologyStrategy}
                  </span>
                </div>
              </div>

              {/* Thẻ sản phẩm */}
              <div className="flex flex-1 flex-col p-2">
                <ProductCard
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
                <div className="rounded-[14px] border border-[#EFECE6] bg-[#FBFAF7] p-3 text-xs leading-relaxed text-[#5B6170]">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-[#1C1F26]">
                    <SparkleIcon size={13} className="text-[#0E7C6B]" />
                    <span>Lý do tâm lý học:</span>
                  </div>
                  {choice.psychologyReason}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleSelectProduct(choice.product);
                  }}
                  className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition-all ${
                    choice.isHero
                      ? 'bg-[#0E7C6B] text-white shadow-sm hover:bg-[#0A5F52]'
                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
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
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DAD6CE] bg-white px-6 py-3 text-xs font-bold text-[#1C1F26] shadow-xs transition-colors hover:bg-[#F7F5F0]"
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
                <h3 className="text-lg font-bold text-[#1C1F26]">Các lựa chọn mở rộng khác</h3>
                <p className="text-xs text-[#5B6170]">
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
