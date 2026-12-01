'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { GiftIcon, HeartIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { Badge } from './Badge';

const pastelBgList = [
  'bg-[#FCF9F2]',
  'bg-[#F3EFE6]',
  'bg-[#FDF3D8]',
  'bg-[#FDE8E1]',
  'bg-[#FCF9F2]',
];

const ProductThumbnail = (props: {
  title: string;
  targetHref: string;
  bgClass: string;
  imageUrl?: string;
  discountPercent?: number;
  badgeLabel?: string;
  matchScore?: number;
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
  onSelect?: () => void;
  wishlistLabel: string;
  matchScoreLabel?: string;
}) => (
  <div className="relative p-2 pb-0">
    {props.onSelect ? (
      <button
        type="button"
        onClick={props.onSelect}
        className="block w-full cursor-pointer overflow-hidden rounded-[16px] text-left focus:outline-hidden"
      >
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
      </button>
    ) : (
      <Link href={props.targetHref} className="block overflow-hidden rounded-[16px]">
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
      </Link>
    )}

    <div className="pointer-events-none absolute top-4 left-4 flex flex-col items-start gap-1">
      {props.discountPercent && props.discountPercent > 0 ? (
        <Badge variant="discount">-{props.discountPercent}%</Badge>
      ) : null}
      {props.badgeLabel ? <Badge variant="tag">{props.badgeLabel}</Badge> : null}
    </div>

    <div className="absolute top-3.5 right-3.5 z-10">
      <button
        type="button"
        aria-label={props.wishlistLabel}
        onClick={props.onToggleWishlist}
        className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-all ${
          props.isWishlisted
            ? 'border-[#EF6B5B] bg-[#EF6B5B] text-white'
            : 'border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#FCF9F2]'
        }`}
      >
        <HeartIcon size={18} className={props.isWishlisted ? 'fill-current' : ''} strokeWidth={2} />
      </button>
    </div>

    {typeof props.matchScore === 'number' && (
      <div
        aria-label={props.matchScoreLabel}
        className="absolute right-4 bottom-2 inline-flex items-baseline gap-1 rounded-full border border-[#ECE6DA] bg-[#FDF3D8] px-2.5 py-1 text-sm font-bold text-[#23272D] shadow-sm"
      >
        <span className="text-base leading-none font-bold">{props.matchScore.toFixed(1)}</span>
        <span className="text-[11px] font-semibold text-[#23272D]/80">/10 hợp</span>
      </div>
    )}
  </div>
);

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
}) => (
  <div className="flex flex-1 flex-col gap-2 p-3.5 px-4">
    {props.onSelect ? (
      <button
        type="button"
        onClick={props.onSelect}
        className="line-clamp-2 cursor-pointer text-left text-[15px] leading-snug font-bold text-[#23272D] transition-colors hover:text-[#EF6B5B] focus:outline-hidden"
      >
        {props.title}
      </button>
    ) : (
      <Link
        href={props.targetHref}
        className="line-clamp-2 text-[15px] leading-snug font-bold text-[#23272D] transition-colors hover:text-[#EF6B5B]"
      >
        {props.title}
      </Link>
    )}

    {props.meaningQuote ? (
      <div className="rounded-[10px] bg-[#FDE8E1] p-2 text-xs leading-relaxed font-semibold text-[#D95D4C] italic">
        {props.meaningQuote}
      </div>
    ) : null}

    {props.recipientName && props.giftForLabel && (
      <div className="text-xs font-semibold text-[#7D828A]">{props.giftForLabel}</div>
    )}

    <div className="mt-auto flex items-baseline gap-2 pt-1">
      <span className="text-lg font-extrabold text-[#23272D] sm:text-xl">
        {formatCurrencyVnd(props.price)}
      </span>
      {props.originalPrice && props.originalPrice > props.price ? (
        <span className="text-xs font-semibold text-[#7D828A] line-through">
          {formatCurrencyVnd(props.originalPrice)}
        </span>
      ) : null}
    </div>

    {(Boolean(props.merchantName) || Boolean(props.deliveryBadge)) && (
      <div className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-[#7D828A]">
        {props.merchantName && <span>{props.merchantName}</span>}
        {props.merchantName && props.deliveryBadge && (
          <span className="h-1 w-1 rounded-full bg-[#7D828A]" />
        )}
        {props.deliveryBadge && <span>{props.deliveryBadge}</span>}
      </div>
    )}
  </div>
);

// Reusable Product Card conforming to GiftMatch MVP visual standards (M03, M04, M07, M08).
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
  onToggleWishlist?: (id: string) => void;
  onSelect?: (id: string) => void;
  affiliateUrl?: string;
  href?: string;
  bgIndex?: number;
  className?: string;
}) => {
  const t = useTranslations('CommonUI');
  const bgClass = pastelBgList[(props.bgIndex ?? 0) % pastelBgList.length] ?? 'bg-[#FDF3D8]';
  const targetHref = props.href ?? `/dashboard/products/${props.id}`;

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-[24px] border border-[#ECE6DA] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(28,31,38,0.1)] ${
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
        onToggleWishlist={() => props.onToggleWishlist?.(props.id)}
        onSelect={props.onSelect ? () => props.onSelect?.(props.id) : undefined}
        wishlistLabel={t('save_to_wishlist')}
        matchScoreLabel={
          typeof props.matchScore === 'number'
            ? t('match_score_format', { score: props.matchScore })
            : undefined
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
        giftForLabel={
          props.recipientName ? t('gift_for', { name: props.recipientName }) : undefined
        }
      />
    </article>
  );
};
