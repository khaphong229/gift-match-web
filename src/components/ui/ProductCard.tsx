'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { GiftIcon, HeartIcon, SparkleIcon } from '@/components/icons';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { Badge } from './Badge';

const pastelBgList = [
  'bg-[#FCF9F2]',
  'bg-[#F3EFE6]',
  'bg-[#FDF3D8]',
  'bg-[#FDE8E1]',
  'bg-[#FCF9F2]',
];

const isExternalHttpUrl = (href: string): boolean => /^https?:\/\//iu.test(href);

const ProductThumbnailSurface = (props: { title: string; bgClass: string; imageUrl?: string }) => (
  <div
    aria-label={props.title}
    className={`h-[196px] ${props.bgClass} relative flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-[1.02]`}
  >
    {props.imageUrl ? (
      <Image
        src={props.imageUrl}
        alt={props.title}
        fill
        sizes="(max-width: 768px) 100vw, 300px"
        className="object-cover object-center"
        unoptimized
      />
    ) : (
      <div className="flex flex-col items-center justify-center gap-2 text-[#7D828A]">
        <GiftIcon size={48} className="stroke-[1.5] opacity-70" />
      </div>
    )}
  </div>
);

const ProductThumbnail = (props: {
  title: string;
  targetHref: string;
  bgClass: string;
  imageUrl?: string;
  discountPercent?: number;
  badgeLabel?: string;
  matchScore?: number;
  isWishlisted?: boolean;
  hideWishlistButton?: boolean;
  onToggleWishlist?: () => void;
  onSelect?: () => void;
  wishlistLabel: string;
  matchScoreLabel?: string;
}) => {
  const renderMediaLink = () => {
    if (props.onSelect) {
      return (
        <button
          type="button"
          onClick={props.onSelect}
          className="block w-full cursor-pointer overflow-hidden rounded-[16px] text-left focus:outline-hidden"
        >
          <ProductThumbnailSurface
            title={props.title}
            bgClass={props.bgClass}
            imageUrl={props.imageUrl}
          />
        </button>
      );
    }

    if (isExternalHttpUrl(props.targetHref)) {
      return (
        <a
          href={props.targetHref}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block overflow-hidden rounded-[16px]"
        >
          <ProductThumbnailSurface
            title={props.title}
            bgClass={props.bgClass}
            imageUrl={props.imageUrl}
          />
        </a>
      );
    }

    return (
      <Link href={props.targetHref} className="block overflow-hidden rounded-[16px]">
        <ProductThumbnailSurface
          title={props.title}
          bgClass={props.bgClass}
          imageUrl={props.imageUrl}
        />
      </Link>
    );
  };

  return (
    <div className="relative p-2 pb-0">
      {renderMediaLink()}

      <div className="pointer-events-none absolute top-4 left-4 flex flex-col items-start gap-1">
        {props.discountPercent && props.discountPercent > 0 ? (
          <Badge variant="discount">-{props.discountPercent}%</Badge>
        ) : null}
        {props.badgeLabel ? <Badge variant="tag">{props.badgeLabel}</Badge> : null}
      </div>

      {!props.hideWishlistButton && (
        <div className="absolute top-3.5 right-3.5 z-10">
          <button
            type="button"
            aria-label={props.wishlistLabel}
            title={props.wishlistLabel}
            onClick={props.onToggleWishlist}
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-gm-card-sm transition-all ${
              props.isWishlisted
                ? 'border-gm-primary bg-gm-primary text-white'
                : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
            }`}
          >
            <HeartIcon
              size={18}
              className={props.isWishlisted ? 'fill-current' : ''}
              strokeWidth={2}
            />
          </button>
        </div>
      )}

      {typeof props.matchScore === 'number' && (
        <div
          aria-label={props.matchScoreLabel}
          className="absolute right-4 bottom-3 inline-flex items-baseline gap-0.5 rounded-full border border-gm-outline bg-gm-surface px-2.5 py-1 text-sm font-bold shadow-gm-card-sm"
        >
          <span className="text-sm leading-none font-bold text-gm-primary-ink tabular-nums">
            {props.matchScore.toFixed(1)}
          </span>
          <span className="text-[11px] font-semibold text-gm-ink-muted">/10</span>
        </div>
      </Link>
    )}

    <div className="pointer-events-none absolute top-4 left-4 flex flex-col items-start gap-1">
      {props.discountPercent && props.discountPercent > 0 ? (
        <Badge variant="discount">-{props.discountPercent}%</Badge>
      ) : null}
      {props.badgeLabel ? <Badge variant="tag">{props.badgeLabel}</Badge> : null}
    </div>

    {props.hideWishlistButton ? null : (
      <div className="absolute top-3.5 right-3.5 z-10">
        <button
          type="button"
          aria-label={props.wishlistLabel}
          onClick={props.onToggleWishlist}
          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-gm-card-sm transition-all ${
            props.isWishlisted
              ? 'border-gm-primary bg-gm-primary text-white'
              : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
          }`}
        >
          <HeartIcon
            size={18}
            className={props.isWishlisted ? 'fill-current' : ''}
            strokeWidth={2}
          />
        </button>
      </div>
    )}

    {typeof props.matchScore === 'number' && (
      <div
        aria-label={props.matchScoreLabel}
        className="absolute right-4 bottom-3 inline-flex items-baseline gap-0.5 rounded-full border border-gm-outline bg-gm-surface px-2.5 py-1 text-sm font-bold shadow-gm-card-sm"
      >
        <span className="text-sm leading-none font-bold text-gm-primary-ink tabular-nums">
          {props.matchScore.toFixed(1)}
        </span>
        <span className="text-[11px] font-semibold text-gm-ink-muted">/10</span>
      </div>
    )}
  </div>
);

const formatMeaningQuoteText = (quote: string): string => {
  const trimmed = quote.trim();
  if (trimmed.startsWith('“') || trimmed.startsWith('"')) {
    return trimmed;
  }
  return `“${trimmed}”`;
};

const ProductDetails = (props: {
  title: string;
  targetHref: string;
  price: number;
  originalPrice?: number;
  meaningQuote?: string;
  recipientName?: string;
  merchantName?: string;
  deliveryBadge?: string;
  giftForLabel?: string;
  onSelect?: () => void;
}) => {
  const renderTitle = () => {
    const titleClass =
      'line-clamp-2 min-h-[44px] text-[15px] leading-[22px] font-bold text-gm-ink transition-colors hover:text-gm-primary';

    if (props.onSelect) {
      return (
        <button
          type="button"
          onClick={props.onSelect}
          className={`cursor-pointer text-left focus:outline-hidden ${titleClass}`}
        >
          {props.title}
        </button>
      );
    }

    if (isExternalHttpUrl(props.targetHref)) {
      return (
        <a
          href={props.targetHref}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={titleClass}
        >
          {props.title}
        </a>
      );
    }

    return (
      <Link href={props.targetHref} className={titleClass}>
        {props.title}
      </Link>
    );
  };

  return (
    <div className="flex flex-1 flex-col gap-2 px-4 pt-3 pb-4">
      {renderTitle()}

      {props.recipientName && props.giftForLabel && (
        <div className="text-xs font-semibold text-gm-ink-muted">{props.giftForLabel}</div>
      )}

      <div className="mt-auto flex items-baseline gap-2 pt-0.5">
        <span className="text-xl leading-7 font-extrabold text-gm-ink tabular-nums">
          {formatCurrencyVnd(props.price)}
        </span>
        {props.originalPrice && props.originalPrice > props.price ? (
          <span className="text-[13px] font-medium text-gm-ink-muted tabular-nums line-through">
            {formatCurrencyVnd(props.originalPrice)}
          </span>
        ) : null}
      </div>

      {(Boolean(props.merchantName) || Boolean(props.deliveryBadge)) && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-gm-ink-secondary">
          {props.merchantName && <span>{props.merchantName}</span>}
          {props.merchantName && props.deliveryBadge && (
            <span className="h-1 w-1 rounded-full bg-gm-ink-muted" />
          )}
          {props.deliveryBadge && <span>{props.deliveryBadge}</span>}
        </div>
      )}

      {props.meaningQuote ? (
        <div
          title={props.meaningQuote}
          className="mt-1 flex items-start gap-2 rounded-xl bg-gm-primary-soft px-3 py-2.5"
        >
          <SparkleIcon size={14} className="mt-0.5 shrink-0 text-gm-primary" />
          <span className="line-clamp-2 font-serif text-[13px] leading-[19px] text-gm-ink italic">
            {formatMeaningQuoteText(props.meaningQuote)}
          </span>
        </div>
      ) : null}
    </div>
  );
};

// Reusable Product Card conforming to GiftMatch Design System (Figma: `ProductCard`).
export const ProductCard = (props: {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string;
  matchScore?: number;
  discountPercent?: number;
  meaningQuote?: string;
  merchantName?: string;
  deliveryBadge?: string;
  recipientName?: string;
  badgeLabel?: string;
  isWishlisted?: boolean;
  hideWishlistButton?: boolean;
  embedded?: boolean;
  onToggleWishlist?: (id: string) => void;
  onSelect?: (id: string) => void;
  affiliateUrl?: string;
  href?: string;
  bgIndex?: number;
  className?: string;
}) => {
  const bgClass = pastelBgList[(props.bgIndex ?? 0) % pastelBgList.length] ?? 'bg-[#FDF3D8]';
  const targetHref = props.href ?? `/kho-qua/${props.id}`;

  const shellClasses = props.embedded
    ? 'border-0 bg-transparent shadow-none'
    : 'rounded-gm-card border border-gm-outline bg-gm-surface shadow-gm-card-sm transition-shadow duration-200 hover:shadow-gm-card-hover';

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden ${shellClasses} ${
        props.className ?? ''
      }`}
    >
      <ProductThumbnail
        title={props.title}
        targetHref={targetHref}
        bgClass={bgClass}
        imageUrl={props.imageUrl}
        discountPercent={props.discountPercent}
        badgeLabel={props.badgeLabel}
        matchScore={props.matchScore}
        isWishlisted={props.isWishlisted}
        hideWishlistButton={props.hideWishlistButton}
        onToggleWishlist={() => props.onToggleWishlist?.(props.id)}
        onSelect={props.onSelect ? () => props.onSelect?.(props.id) : undefined}
        wishlistLabel={props.isWishlisted ? 'Bỏ khỏi danh sách ước' : 'Lưu vào danh sách ước'}
        matchScoreLabel={
          typeof props.matchScore === 'number' ? `${props.matchScore}/10 hợp` : undefined
        }
      />

      <ProductDetails
        title={props.title}
        targetHref={targetHref}
        price={props.price}
        originalPrice={props.originalPrice}
        meaningQuote={props.meaningQuote}
        recipientName={props.recipientName}
        merchantName={props.merchantName}
        deliveryBadge={props.deliveryBadge}
        onSelect={props.onSelect ? () => props.onSelect?.(props.id) : undefined}
        giftForLabel={props.recipientName ? `cho ${props.recipientName}` : undefined}
      />

      {props.footerAction ? <div className="px-4 pb-4">{props.footerAction}</div> : null}
    </article>
  );
};
