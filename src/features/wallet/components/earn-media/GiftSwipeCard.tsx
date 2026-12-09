'use client';

/**
 * Khung hiển thị 1 món quà tràn viền `9:16` theo phong cách TikTok/Reels (`GiftSwipeCard`):
 * ảnh quà chiếm trọn khung hình, nút yêu thích nổi tối giản bên phải, và thông tin tên quà,
 * nhãn ưu đãi / trạng thái tính giờ cùng giá bán hiển thị gọn gàng ở phần dưới.
 */

import Image from 'next/image';
import { useState } from 'react';
import { ChevronRightIcon, GiftIllustration, HeartIcon } from '@/components/icons';
import { Badge } from '@/components/ui';
import type { SwipeCatalogProduct } from '@/features/wallet/types/earnMedia.types';
import { Env } from '@/libs/Env';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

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
 * @param props - Product title, resolved image URL, and load-error state.
 * @returns Full-height background visual layer.
 */
const GiftHeroVisual = (props: {
  title: string;
  imageUrl: string | undefined;
  imageFailed: boolean;
  onImageError: () => void;
}) => {
  const showImage = Boolean(props.imageUrl) && !props.imageFailed;

  return (
    <div className="relative h-full w-full bg-gm-ink">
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
          <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-white/10 bg-white/6 backdrop-blur-xs">
            <GiftIllustration name="box" size={92} />
          </div>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gm-ink/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-gm-ink/85"
      />
    </div>
  );
};

/**
 * Renders compact contextual badges above the gift title when deal, status, or tag data exists.
 *
 * @param props - Product item alongside active tracking and rewarded flags.
 * @returns Row of minimalist status/deal badges, or `null` when empty.
 */
const GiftContextualBadges = (props: {
  product: SwipeCatalogProduct;
  isTracking: boolean;
  isRewarded: boolean;
}) => {
  const discount = props.product.discountPercent ?? 0;

  let dealLabel: string | null = null;
  if (discount >= 25) {
    dealLabel = 'Flash sale';
  } else if (discount >= 15) {
    dealLabel = 'Hot deal';
  }

  let statusBadge: { label: string; variant: 'success' | 'warning' } | null = null;
  if (props.isRewarded) {
    statusBadge = { label: 'Đã nhận xu', variant: 'success' };
  } else if (props.isTracking) {
    statusBadge = { label: 'Đang tính giờ', variant: 'warning' };
  }

  const tagText = props.product.merchantName ?? props.product.category ?? null;
  const hasAny =
    dealLabel !== null ||
    statusBadge !== null ||
    tagText !== null ||
    typeof props.product.matchScore === 'number';

  if (!hasAny) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 pr-12">
      {dealLabel !== null && <Badge variant="primary">{dealLabel}</Badge>}

      {statusBadge !== null && <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>}

      {typeof props.product.matchScore === 'number' && (
        <Badge variant="score">{`${props.product.matchScore.toFixed(1)}/10`}</Badge>
      )}

      {tagText !== null && (
        <Badge variant="neutral" className="max-w-38 truncate">
          {tagText}
        </Badge>
      )}
    </div>
  );
};

/**
 * Renders a single full-bleed 9:16 gift slide inside `GiftSwipeModal`.
 *
 * @param props - Gift product DTO, slide index, tracking/reward/wishlist state, and action callbacks.
 * @returns Full-screen vertical gift card.
 */
export const GiftSwipeCard = (props: {
  product: SwipeCatalogProduct;
  slideIndex: number;
  isTracking: boolean;
  isRewarded: boolean;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onOpenDetail?: (productId: number) => void;
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  const resolvedImageUrl = resolveGiftImageUrl(props.product.imageUrl);
  const hasOriginalPrice =
    Boolean(props.product.originalPrice) &&
    (props.product.originalPrice ?? 0) > props.product.price;
  const hasDiscount =
    Boolean(props.product.discountPercent) && (props.product.discountPercent ?? 0) > 0;

  return (
    <article
      data-slide-index={props.slideIndex}
      className="relative h-full w-full shrink-0 cursor-pointer overflow-hidden bg-gm-ink select-none"
    >
      <GiftHeroVisual
        title={props.product.title}
        imageUrl={resolvedImageUrl}
        imageFailed={imageFailed}
        onImageError={() => {
          setImageFailed(true);
        }}
      />

      <button
        type="button"
        aria-label="Lưu vào wishlist"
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
            ? 'border-gm-primary-hover bg-gm-primary-hover text-white shadow-gm-card-hover'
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

        <h3 className="line-clamp-2 pr-14 text-lg leading-snug font-semibold tracking-tight text-white drop-shadow-xs sm:text-xl">
          {props.product.title}
        </h3>

        {props.product.meaningQuote && (
          <p className="line-clamp-1 pr-14 text-xs font-medium text-white/75 italic">
            {props.product.meaningQuote}
          </p>
        )}

        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-bold tracking-tight text-gm-coin tabular-nums">
              {formatCurrencyVnd(props.product.price)}
            </span>

            {hasOriginalPrice && props.product.originalPrice !== undefined && (
              <span className="text-sm font-semibold text-white/50 tabular-nums line-through">
                {formatCurrencyVnd(props.product.originalPrice)}
              </span>
            )}

            {hasDiscount && props.product.discountPercent !== undefined && (
              <Badge variant="discount">{`-${props.product.discountPercent}%`}</Badge>
            )}
          </div>

          {props.onOpenDetail && (
            <button
              type="button"
              aria-label={`Xem chi tiết ${props.product.title}`}
              onPointerDown={(event) => {
                event.stopPropagation();
              }}
              onClick={(event) => {
                event.stopPropagation();
                props.onOpenDetail?.(props.product.productId);
              }}
              className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25 active:scale-95"
            >
              <span>Xem chi tiết</span>
              <ChevronRightIcon size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
