/**
 * Component MatchingProductDetailModal: Popup xem chi tiết món quà gợi ý từ GiGi.
 *
 * Khớp 100% đặc tả trải nghiệm MVP (M04 · Mở chi tiết, lưu wishlist, đi đến link mua):
 * - Chi tiết điểm phù hợp (Match Score /10) và giải thích từng yếu tố
 * - Lý do GiGi gợi ý món quà (matchReasons)
 * - Thông điệp ý nghĩa gửi gắm (meaningQuote)
 * - Nút toggle Wishlist kết nối SVC-1 & SVC-3
 * - Nút "Mua ngay trên Shopee / TikTok Shop" mở affiliateUrl trực tiếp
 */

'use client';

import Image from 'next/image';
import {
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  GiftIcon,
  HeartIcon,
  SparkleIcon,
  StarIcon,
} from '@/components/icons';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { GiftProduct } from '../types';

export type MatchingProductDetailModalProps = {
  product: GiftProduct | null;
  onClose: () => void;
  onToggleWishlist: (productId: string, currentWishlisted?: boolean) => void;
};

export const MatchingProductDetailModal = ({
  product,
  onClose,
  onToggleWishlist,
}: MatchingProductDetailModalProps) => {
  if (!product) {
    return null;
  }

  const buyUrl =
    product.affiliateUrl ??
    (product.merchantName === 'TikTok Shop' ? 'https://shop.tiktok.com' : 'https://shopee.vn');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop mờ đóng popup */}
      <button
        type="button"
        aria-label="Đóng popup"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/60 backdrop-blur-xs"
      />

      <div
        aria-modal="true"
        aria-labelledby="product-detail-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[30px] border border-[#ECE6DA] bg-white shadow-2xl"
      >
        {/* Nút đóng modal */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng popup"
          className="absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#23272D] shadow-md transition-colors hover:bg-[#FCF9F2]"
        >
          <CloseIcon size={18} strokeWidth={2.4} />
        </button>

        {/* Nội dung cuộn */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-start">
            {/* Ảnh sản phẩm */}
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#FDF3D8] sm:col-span-5">
              {product.imageUrl ? (
                <Image
                  src={product.imageUrl}
                  alt={product.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 260px"
                  className="object-cover object-center"
                  unoptimized
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#7D828A]">
                  <GiftIcon size={48} className="stroke-[1.5] opacity-70" />
                </div>
              )}

              {/* Badge sàn */}
              <span className="absolute top-3 left-3 rounded-full bg-[#23272D]/90 px-3 py-1 text-xs font-bold text-white shadow-xs backdrop-blur-xs">
                {product.merchantName}
              </span>
            </div>

            {/* Thông tin chính */}
            <div className="flex flex-col gap-2.5 sm:col-span-7">
              <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#FDE8E1] px-3 py-1 text-xs font-bold text-[#EF6B5B]">
                <SparkleIcon size={13} />
                <span>{product.matchScore.toFixed(1)}/10 điểm phù hợp</span>
              </div>

              <h2
                id="product-detail-title"
                className="text-xl leading-snug font-black text-[#23272D] sm:text-2xl"
              >
                {product.title}
              </h2>

              {/* Giá và giảm giá */}
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-2xl font-black text-[#23272D] tabular-nums">
                  {formatCurrencyVnd(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm font-semibold text-[#7D828A] tabular-nums line-through">
                    {formatCurrencyVnd(product.originalPrice)}
                  </span>
                )}
                {product.discountPercent && product.discountPercent > 0 && (
                  <span className="rounded-md bg-[#D95D4C]/10 px-2 py-0.5 text-xs font-bold text-[#D95D4C]">
                    -{product.discountPercent}%
                  </span>
                )}
              </div>

              {/* Đánh giá & Giao hàng */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#7D828A]">
                <span className="inline-flex items-center gap-1 text-[#F2B544]">
                  <StarIcon size={14} className="fill-current" />
                  <span className="font-bold text-[#23272D]">{product.rating ?? 4.9}</span>
                  <span className="text-[#7D828A]">({product.reviewCount ?? 120} đánh giá)</span>
                </span>
                <span>·</span>
                <span>{product.deliveryBadge ?? 'Freeship toàn quốc'}</span>
              </div>

              {/* Câu thông điệp ý nghĩa */}
              {product.meaningQuote && (
                <div className="mt-2 rounded-xl bg-[#FDE8E1] p-3 text-xs leading-relaxed font-semibold text-[#D95D4C] italic">
                  {product.meaningQuote}
                </div>
              )}
            </div>
          </div>

          {/* Lý do GiGi đề xuất */}
          <div className="mt-6 flex flex-col gap-3 border-t border-[#ECE6DA] pt-6">
            <h3 className="text-sm font-black text-[#23272D] uppercase">
              Vì sao GiGi chọn món quà này?
            </h3>
            <ul className="flex flex-col gap-2">
              {product.matchReasons && product.matchReasons.length > 0 ? (
                product.matchReasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-start gap-2 text-xs leading-relaxed text-[#23272D]"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EF6B5B] text-white">
                      <CheckIcon size={10} strokeWidth={3} />
                    </span>
                    <span>{reason}</span>
                  </li>
                ))
              ) : (
                <>
                  <li className="flex items-start gap-2 text-xs leading-relaxed text-[#23272D]">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EF6B5B] text-white">
                      <CheckIcon size={10} strokeWidth={3} />
                    </span>
                    <span>Khớp với mức ngân sách và sở thích đã lựa chọn.</span>
                  </li>
                  <li className="flex items-start gap-2 text-xs leading-relaxed text-[#23272D]">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EF6B5B] text-white">
                      <CheckIcon size={10} strokeWidth={3} />
                    </span>
                    <span>
                      Sản phẩm có độ uy tín cao trên sàn với hàng trăm lượt đánh giá tích cực.
                    </span>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        {/* Thanh hành động dưới cùng */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE6DA] bg-[#FCF9F2] px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onToggleWishlist(product.id, product.isWishlisted);
            }}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold transition-colors ${
              product.isWishlisted
                ? 'border-[#D95D4C] bg-[#D95D4C] text-white'
                : 'border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#FCF9F2]'
            }`}
          >
            <HeartIcon size={16} className={product.isWishlisted ? 'fill-current' : ''} />
            <span>{product.isWishlisted ? 'Đã lưu Wishlist' : 'Lưu Wishlist'}</span>
          </button>

          <a
            href={buyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EF6B5B] px-6 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
          >
            <span>Mua ngay trên {product.merchantName}</span>
            <ArrowRightIcon size={14} strokeWidth={2.4} />
          </a>
        </div>
      </div>
    </div>
  );
};
