'use client';

/**
 * Khung hiển thị 1 món quà tràn viền `9:16` theo phong cách TikTok/Reels (`GiftSwipeCard`):
 * ảnh quà chiếm trọn khung hình, nút yêu thích nổi tối giản bên phải, và thông tin tên quà,
 * nhãn ưu đãi / trạng thái tính giờ cùng giá bán hiển thị gọn gàng ở phần dưới.
 */

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { FeatureIcon, HeartIcon } from '@/components/icons';
import type { SwipeCatalogProduct } from '@/features/wallet/types/earnMedia.types';
import { Env } from '@/libs/Env';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

const STUDIO_GRADIENT_CLASSES = [
  'bg-linear-to-br from-[#132A26] via-[#1D463E] to-[#0D1317]',
  'bg-linear-to-br from-[#2B1F19] via-[#4A3224] to-[#111318]',
  'bg-linear-to-br from-[#181E34] via-[#2A355C] to-[#0E1118]',
  'bg-linear-to-br from-[#2B1A24] via-[#4B2B3B] to-[#111217]',
] as const;

/**
 * Resolves a product image URL, prefixing relative `/api/*` paths with the API Gateway origin.
 *
 * @param rawUrl - Raw image URL from `SwipeCatalogProduct`.
 * @returns Valid image URL, or `undefined` when absent.
 */
const resolveGiftImageUrl = (rawUrl: string | undefined): string | undefined => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.startsWith('/api/')) {
    const gatewayOrigin = Env.NEXT_PUBLIC_API_GATEWAY_URL.replace(/\/api\/v\d+\/?$/u, '');
    return `${gatewayOrigin}${trimmed}`;
  }
  return trimmed;
};

/**
 * Renders the full-bleed gift hero visual with studio fallback when an image is unavailable.
 *
 * @param props - Product title, resolved image URL, studio gradient class, and load-error flag.
 * @returns Full-height background visual layer.
 */
const GiftHeroVisual = (props: {
  title: string;
  imageUrl: string | undefined;
  gradientClass: string;
  imageFailed: boolean;
  onImageError: () => void;
}) => {
  const showImage = Boolean(props.imageUrl) && !props.imageFailed;

  return (
    <div className={`relative h-full w-full ${props.gradientClass}`}>
      {showImage && props.imageUrl ? (
        <Image
          src={props.imageUrl}
          alt={props.title}
          fill
          sizes="(max-width: 640px) 100vw, 480px"
          className="pointer-events-none object-cover object-center select-none"
          unoptimized
          onError={props.onImageError}
        />
      ) : (
        <div className="pointer-events-none flex h-full w-full items-center justify-center pb-24">
          <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-white/10 bg-white/6 shadow-[0_0_80px_rgba(242,181,68,0.18)] backdrop-blur-xs">
            <FeatureIcon name="gift" size={92} />
          </div>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-linear-to-t from-black/95 via-black/62 to-transparent"
      />
    </div>
  );
};

/**
 * Renders compact contextual badges above the gift title when deal, status, or tag data exists.
 *
 * @param props - Product item alongside active tracking and rewarded flags.
 * @returns Row of minimalist status/deal pills, or `null` when empty.
 */
const GiftContextualBadges = (props: {
  product: SwipeCatalogProduct;
  isTracking: boolean;
  isRewarded: boolean;
}) => {
  const t = useTranslations('Wallet');
  const discount = props.product.discountPercent ?? 0;

  let dealLabel: string | null = null;
  if (discount >= 25) {
    dealLabel = t('swipe_badge_flash_sale');
  } else if (discount >= 15) {
    dealLabel = t('swipe_badge_hot_deal');
  }

  let statusLabel: string | null = null;
  let statusClass = '';
  if (props.isRewarded) {
    statusLabel = t('swipe_badge_rewarded');
    statusClass = 'border-emerald-400/35 bg-emerald-500/20 text-emerald-200';
  } else if (props.isTracking) {
    statusLabel = t('swipe_badge_tracking');
    statusClass = 'border-[#F2B544]/45 bg-[#F2B544]/20 text-[#F2B544]';
  }

  const tagText = props.product.merchantName ?? props.product.category ?? null;
  const hasAny =
    dealLabel !== null ||
    statusLabel !== null ||
    tagText !== null ||
    typeof props.product.matchScore === 'number';

  if (!hasAny) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 pr-12">
      {dealLabel !== null && (
        <span className="rounded-full bg-[#D9573D] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
          {dealLabel}
        </span>
      )}

      {statusLabel !== null && (
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs ${statusClass}`}
        >
          {statusLabel}
        </span>
      )}

      {typeof props.product.matchScore === 'number' && (
        <span className="rounded-full border border-white/20 bg-white/12 px-2.5 py-0.5 text-[11px] font-bold text-[#CFE8D8] backdrop-blur-xs">
          {`${props.product.matchScore.toFixed(1)}/10`}
        </span>
      )}

      {tagText !== null && (
        <span className="max-w-[150px] truncate rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/85 backdrop-blur-xs">
          {tagText}
        </span>
      )}
    </div>
  );
};

/**
 * Renders a single full-bleed 9:16 gift slide inside `GiftSwipeModal`.
 *
 * @param props - Gift product DTO, slide index, tracking/reward/wishlist state, and wishlist toggle.
 * @returns Full-screen vertical gift card.
 */
export const GiftSwipeCard = (props: {
  product: SwipeCatalogProduct;
  slideIndex: number;
  isTracking: boolean;
  isRewarded: boolean;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
}) => {
  const tCommon = useTranslations('CommonUI');
  const [imageFailed, setImageFailed] = useState(false);

  const resolvedImageUrl = resolveGiftImageUrl(props.product.imageUrl);
  const gradientClass =
    STUDIO_GRADIENT_CLASSES[props.slideIndex % STUDIO_GRADIENT_CLASSES.length] ??
    STUDIO_GRADIENT_CLASSES[0];
  const hasOriginalPrice =
    Boolean(props.product.originalPrice) &&
    (props.product.originalPrice ?? 0) > props.product.price;
  const hasDiscount =
    Boolean(props.product.discountPercent) && (props.product.discountPercent ?? 0) > 0;

  return (
    <article className="relative h-full w-full shrink-0 overflow-hidden bg-[#0D0F14] select-none">
      <GiftHeroVisual
        title={props.product.title}
        imageUrl={resolvedImageUrl}
        gradientClass={gradientClass}
        imageFailed={imageFailed}
        onImageError={() => {
          setImageFailed(true);
        }}
      />

      <button
        type="button"
        aria-label={tCommon('save_to_wishlist')}
        aria-pressed={props.isWishlisted}
        onPointerDown={(event) => {
          event.stopPropagation();
        }}
        onClick={(event) => {
          event.stopPropagation();
          props.onToggleWishlist(props.product.productId);
        }}
        className={`absolute right-4 bottom-36 z-20 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-90 ${
          props.isWishlisted
            ? 'border-[#D9573D] bg-[#D9573D] text-white shadow-[0_6px_20px_rgba(217,87,61,0.5)]'
            : 'border-white/20 bg-black/45 text-white hover:bg-black/65'
        }`}
      >
        <HeartIcon size={20} className={props.isWishlisted ? 'fill-current' : ''} strokeWidth={2} />
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 p-5 pb-7 sm:p-6 sm:pb-8">
        <GiftContextualBadges
          product={props.product}
          isTracking={props.isTracking}
          isRewarded={props.isRewarded}
        />

        <h3 className="line-clamp-2 pr-14 text-lg leading-snug font-extrabold tracking-tight text-white drop-shadow-xs sm:text-xl">
          {props.product.title}
        </h3>

        {props.product.meaningQuote && (
          <p className="line-clamp-1 pr-14 text-xs font-medium text-white/75 italic">
            {props.product.meaningQuote}
          </p>
        )}

        <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-black tracking-tight text-[#F2B544]">
            {formatCurrencyVnd(props.product.price)}
          </span>

          {hasOriginalPrice && props.product.originalPrice !== undefined && (
            <span className="text-sm font-semibold text-white/50 line-through">
              {formatCurrencyVnd(props.product.originalPrice)}
            </span>
          )}

          {hasDiscount && props.product.discountPercent !== undefined && (
            <span className="rounded-full bg-[#D9573D] px-2 py-0.5 text-xs font-extrabold text-white">
              {`-${props.product.discountPercent}%`}
            </span>
          )}
        </div>
      </div>
    </article>
  );
};
