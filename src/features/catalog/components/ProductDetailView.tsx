/**
 * Màn hình Chi tiết Sản phẩm & Click Affiliate (/products/[id] & /kho-qua/[id] — M03).
 *
 * Hỗ trợ đầy đủ cả trạng thái ACTIVE (2 cột + hộp chốt đơn dính + chọn Người nhận từ SVC-1 + thanh CTA mobile)
 * và trạng thái OUT_OF_STOCK (tương thích Wishlist SVC-1 kèm 4 sản phẩm thay thế còn hàng).
 */

'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRightIcon,
  CheckIcon,
  GiftIcon,
  GigiMascot,
  HeartIcon,
  SparkleIcon,
  StarIcon,
} from '@/components/icons';
import { BackButton, Badge, InlineAlert, ProductCard } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  fetchCatalogProductDetail,
  fetchUserCatalogContext,
  saveCatalogWishlistItem,
  triggerAffiliateClick,
} from '../slices/catalogSlice';
import type { CatalogProductItem, WishlistRecipientOption } from '../types';
import {
  computeDiscountPercent,
  formatMerchantDisplayName,
  isSafeHttpsUrl,
} from '../utils/catalogHelpers';

const ProductNotFoundState = (props: { title: string; description: string; backLabel: string }) => (
  <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 px-4 py-16 text-center">
    <GigiMascot variant="empty" size={120} />
    <h1 className="text-2xl font-black text-[#23272D]">{props.title}</h1>
    <p className="text-sm font-medium text-[#7D828A]">{props.description}</p>
    <Link
      href="/products"
      className="rounded-full bg-[#EF6B5B] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#D95D4C]"
    >
      {props.backLabel}
    </Link>
  </div>
);

const ProductGalleryColumn = (props: {
  product: CatalogProductItem;
  activeImage: string;
  gallery: string[];
  merchantLabel: string;
  discountPercent?: number;
  isOutOfStock: boolean;
  onSelectImage: (url: string) => void;
}) => {
  const t = useTranslations('Catalog');

  return (
    <div className="flex flex-col gap-6 lg:col-span-7">
      <div className="overflow-hidden rounded-[28px] border border-[#ECE6DA] bg-white p-3 shadow-xs">
        <div className="relative h-[320px] w-full overflow-hidden rounded-[20px] bg-[#FCF9F2] sm:h-[420px]">
          {props.activeImage ? (
            <Image
              src={props.activeImage}
              alt={props.product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 640px"
              className={`object-cover object-center ${props.isOutOfStock ? 'opacity-70 grayscale-[35%]' : ''}`}
              unoptimized
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#7D828A]">
              <GiftIcon size={64} />
            </div>
          )}

          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            {props.discountPercent ? (
              <Badge variant="discount">-{props.discountPercent}%</Badge>
            ) : null}
            <Badge variant="tag">{props.merchantLabel}</Badge>
          </div>
        </div>

        {props.gallery.length > 1 && (
          <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
            {props.gallery.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => {
                  props.onSelectImage(imgUrl);
                }}
                className={`relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                  props.activeImage === imgUrl
                    ? 'border-[#EF6B5B] shadow-xs'
                    : 'border-[#ECE6DA] opacity-75 hover:opacity-100'
                }`}
              >
                <Image
                  src={imgUrl}
                  alt={`${props.product.name} ${idx + 1}`}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <section className="flex flex-col gap-3 rounded-[24px] border border-[#EF6B5B]/25 bg-[#FDE8E1]/65 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#D95D4C] uppercase">
          <SparkleIcon size={15} />
          <span>{t('detail_meaning_heading')}</span>
        </div>
        <blockquote className="text-base leading-relaxed font-bold text-[#23272D] italic sm:text-lg">
          “{props.product.customMeaningText}”
        </blockquote>
        {props.product.meanings.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {props.product.meanings.map((meaning) => (
              <Link
                key={meaning.id}
                href={`/products?meaning=${encodeURIComponent(meaning.slug)}`}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#D95D4C] shadow-2xs transition-colors hover:bg-[#EF6B5B] hover:text-white"
              >
                {meaning.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-extrabold text-[#23272D]">{t('detail_description_title')}</h2>
        <p className="text-sm leading-relaxed text-[#4B5058]">
          {props.product.description ?? t('detail_description_fallback')}
        </p>
        {props.product.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-[#ECE6DA] pt-4">
            {props.product.tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/products?tag=${encodeURIComponent(tag.slug)}`}
                className="rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-1 text-xs font-semibold text-[#4B5058] transition-colors hover:border-[#EF6B5B] hover:text-[#D95D4C]"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const ProductDecisionCard = (props: {
  product: CatalogProductItem;
  recipients: WishlistRecipientOption[];
  selectedRecipientId?: number;
  isWishlisted: boolean;
  isOutOfStock: boolean;
  clickingBuy: boolean;
  buyButtonLabel: string;
  feedbackNotice: { variant: 'success' | 'error'; text: string } | null;
  onSaveWishlist: (recipientId?: number) => void;
  onOpenAffiliateBuy: () => void;
}) => {
  const t = useTranslations('Catalog');

  return (
    <aside className="lg:col-span-5">
      <div className="flex flex-col gap-5 rounded-[28px] border border-[#ECE6DA] bg-white p-6 shadow-sm lg:sticky lg:top-24">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#7D828A]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3D8] px-2.5 py-0.5 text-[#7A5300]">
              <StarIcon size={12} className="fill-current" />
              {props.product.rating.toFixed(1)} ({props.product.reviewCount})
            </span>
            <span>·</span>
            <span>{t('detail_click_count', { count: props.product.clickCount })}</span>
          </div>

          <h1 className="text-2xl leading-snug font-black text-[#23272D]">{props.product.name}</h1>

          <div className="flex items-baseline gap-3 pt-1">
            <span className="text-3xl font-black text-[#EF6B5B]">
              {formatCurrencyVnd(props.product.price)}
            </span>
            {props.product.originalPrice && props.product.originalPrice > props.product.price && (
              <span className="text-sm font-semibold text-[#7D828A] line-through">
                {formatCurrencyVnd(props.product.originalPrice)}
              </span>
            )}
          </div>
        </div>

        {props.feedbackNotice && (
          <InlineAlert
            variant={props.feedbackNotice.variant === 'error' ? 'error' : 'success'}
            message={props.feedbackNotice.text}
          />
        )}

        <div className="flex flex-col gap-2.5 rounded-[20px] border border-[#ECE6DA] bg-[#FCF9F2] p-4">
          <span className="text-xs font-extrabold text-[#23272D]">
            {t('detail_wishlist_recipient_label')}
          </span>
          <div className="flex flex-wrap gap-2">
            {props.recipients.map((recipient) => {
              const isPicked = props.selectedRecipientId === recipient.id;
              return (
                <button
                  key={recipient.id}
                  type="button"
                  onClick={() => {
                    props.onSaveWishlist(recipient.id);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                    isPicked
                      ? 'border-[#EF6B5B] bg-[#EF6B5B] text-white'
                      : 'border-[#ECE6DA] bg-white text-[#23272D] hover:border-[#EF6B5B] hover:bg-[#FDE8E1]'
                  }`}
                >
                  <HeartIcon size={13} className={isPicked ? 'fill-current' : ''} />
                  <span>{recipient.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                props.onSaveWishlist();
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                props.isWishlisted && !props.selectedRecipientId
                  ? 'border-[#15803D] bg-[#ECFDF5] text-[#15803D]'
                  : 'border-[#ECE6DA] bg-white text-[#4B5058] hover:border-[#EF6B5B]'
              }`}
            >
              {props.isWishlisted ? <CheckIcon size={13} /> : <HeartIcon size={13} />}
              <span>
                {props.isWishlisted ? t('detail_wishlist_saved_btn') : t('detail_wishlist_btn')}
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={props.isOutOfStock || props.clickingBuy}
            onClick={props.onOpenAffiliateBuy}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-6 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#D95D4C] disabled:cursor-not-allowed disabled:bg-[#F3EFE6] disabled:text-[#7D828A]"
          >
            <span>{props.buyButtonLabel}</span>
            {!props.isOutOfStock && <ArrowRightIcon size={16} />}
          </button>

          <Link
            href={`/goi-y-qua?q=${encodeURIComponent(props.product.name)}`}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-5 text-xs font-bold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:bg-[#FCF9F2]"
          >
            <SparkleIcon size={14} className="text-[#EF6B5B]" />
            <span>{t('detail_ask_gigi_cta')}</span>
          </Link>
        </div>

        <p className="text-center text-[11px] font-medium text-[#7D828A]">
          {t('detail_affiliate_disclaimer')}
        </p>
      </div>
    </aside>
  );
};

const ProductRelatedSection = (props: {
  isOutOfStock: boolean;
  items: CatalogProductItem[];
  wishedProductIds: number[];
  onToggleWishlist: (item: CatalogProductItem) => void;
}) => {
  const t = useTranslations('Catalog');

  if (props.items.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4 pt-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-black text-[#23272D]">
            {props.isOutOfStock ? t('detail_alternatives_title') : t('detail_related_title')}
          </h2>
          <p className="text-xs font-medium text-[#7D828A]">
            {props.isOutOfStock ? t('detail_alternatives_subtitle') : t('detail_related_subtitle')}
          </p>
        </div>
        <Link href="/products" className="text-xs font-bold text-[#D95D4C] hover:underline">
          {t('view_all_products')}
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {props.items.map((item, idx) => (
          <ProductCard
            key={item.id}
            id={String(item.id)}
            href={`/products/${item.id}`}
            title={item.name}
            price={item.price}
            originalPrice={item.originalPrice ?? undefined}
            imageUrl={item.thumbnailUrl}
            discountPercent={computeDiscountPercent(item.price, item.originalPrice)}
            meaningQuote={item.customMeaningText ? `“${item.customMeaningText}”` : undefined}
            merchantName={formatMerchantDisplayName(item.merchantSource)}
            isWishlisted={props.wishedProductIds.includes(item.id)}
            onToggleWishlist={() => {
              props.onToggleWishlist(item);
            }}
            bgIndex={idx}
          />
        ))}
      </div>
    </section>
  );
};

const resolveBuyCtaText = (options: {
  isOutOfStock: boolean;
  clickingBuy: boolean;
  outOfStockLabel: string;
  openingLabel: string;
  buyLabel: string;
}): string => {
  if (options.isOutOfStock) {
    return options.outOfStockLabel;
  }
  if (options.clickingBuy) {
    return options.openingLabel;
  }
  return options.buyLabel;
};

/**
 * Hiển thị chi tiết sản phẩm, thông điệp ý nghĩa món quà, lưu Wishlist theo Người nhận và mở link mua Affiliate.
 *
 * @param props - Mã định danh sản phẩm từ URL params.
 * @returns Màn hình chi tiết sản phẩm chuẩn Warm-Cream & Coral.
 */
export const ProductDetailView = (props: { productId: string }) => {
  const t = useTranslations('Catalog');
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const product = useAppSelector((state) => state.catalog.selectedProduct);
  const relatedProducts = useAppSelector((state) => state.catalog.relatedProducts);
  const recipients = useAppSelector((state) => state.catalog.recipients);
  const wishedProductIds = useAppSelector((state) => state.catalog.wishedProductIds);
  const detailStatus = useAppSelector((state) => state.catalog.detailStatus);
  const errorMessage = useAppSelector((state) => state.catalog.errorMessage);

  const [pickedImageState, setPickedImageState] = useState<{
    productId: number;
    url: string;
  } | null>(null);
  const [selectedRecipientId, setSelectedRecipientId] = useState<number>();
  const [clickingBuy, setClickingBuy] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<{
    variant: 'success' | 'error';
    text: string;
  } | null>(null);

  const numericId = Number(props.productId);
  const userId = user?.id ? Number(user.id) : 1;

  useEffect(() => {
    if (Number.isInteger(numericId) && numericId > 0) {
      void dispatch(fetchCatalogProductDetail(numericId));
      void dispatch(fetchUserCatalogContext(userId));
    }
  }, [dispatch, numericId, userId]);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return (
      <ProductNotFoundState
        title={t('detail_not_found_title')}
        description={t('detail_not_found_desc')}
        backLabel={t('back_to_catalog')}
      />
    );
  }

  if (detailStatus === 'loading') {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
        <div className="h-6 w-40 animate-pulse rounded bg-[#F3EFE6]" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-[420px] animate-pulse rounded-[28px] bg-white lg:col-span-7" />
          <div className="h-[420px] animate-pulse rounded-[28px] bg-white lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (detailStatus === 'failed' || !product) {
    return (
      <ProductNotFoundState
        title={t('detail_not_found_title')}
        description={errorMessage ?? t('detail_not_found_desc')}
        backLabel={t('back_to_catalog')}
      />
    );
  }

  const isOutOfStock = product.status === 'OUT_OF_STOCK';
  const merchantLabel = formatMerchantDisplayName(product.merchantSource);
  const gallery = product.images.length > 0 ? product.images : [product.thumbnailUrl];
  const selectedImage =
    pickedImageState && pickedImageState.productId === product.id ? pickedImageState.url : null;
  const activeImage = selectedImage ?? gallery[0] ?? product.thumbnailUrl;
  const buyButtonLabel = resolveBuyCtaText({
    isOutOfStock,
    clickingBuy,
    outOfStockLabel: t('detail_out_of_stock_btn'),
    openingLabel: t('detail_opening_affiliate'),
    buyLabel: t('detail_buy_cta', { merchant: merchantLabel }),
  });

  const handleOpenAffiliateBuy = async () => {
    if (isOutOfStock || clickingBuy) {
      return;
    }
    setClickingBuy(true);
    setFeedbackNotice(null);
    const result = await dispatch(
      triggerAffiliateClick({
        productId: product.id,
        recipientId: selectedRecipientId,
        sourceScreen: 'PRODUCT_DETAIL',
      }),
    );
    setClickingBuy(false);

    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (triggerAffiliateClick.fulfilled.match(result)) {
      const { redirectUrl } = result.payload;
      if (!isSafeHttpsUrl(redirectUrl)) {
        setFeedbackNotice({ variant: 'error', text: t('detail_unsafe_url') });
        return;
      }
      window.open(redirectUrl, '_blank', 'noopener,noreferrer');
      setFeedbackNotice({
        variant: 'success',
        text: t('detail_affiliate_opened', { merchant: merchantLabel }),
      });
    } else {
      setFeedbackNotice({
        variant: 'error',
        text: result.payload?.message ?? t('detail_affiliate_error'),
      });
    }
  };

  const handleSaveWishlist = async (recipientId?: number) => {
    setSelectedRecipientId(recipientId);
    const result = await dispatch(
      saveCatalogWishlistItem({
        userId,
        productId: product.id,
        recipientId,
        productName: product.name,
        price: product.price,
      }),
    );
    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (saveCatalogWishlistItem.fulfilled.match(result)) {
      setFeedbackNotice({
        variant: 'success',
        text: result.payload.alreadySaved
          ? t('wishlist_already_saved')
          : t('wishlist_saved_success'),
      });
    } else {
      setFeedbackNotice({ variant: 'error', text: t('wishlist_save_error') });
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 pb-28 sm:px-8 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BackButton fallbackHref="/products" label={t('back_to_catalog')} />
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-semibold text-[#7D828A]"
          >
            <Link href="/products" className="hover:text-[#EF6B5B]">
              {t('breadcrumb_catalog')}
            </Link>
            <span>/</span>
            {product.meanings[0] && (
              <>
                <Link
                  href={`/products?meaning=${encodeURIComponent(product.meanings[0].slug)}`}
                  className="hover:text-[#EF6B5B]"
                >
                  {product.meanings[0].name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="max-w-[200px] truncate text-[#23272D] sm:max-w-xs">
              {product.name}
            </span>
          </nav>
        </div>
        <span className="rounded-full border border-[#ECE6DA] bg-white px-3 py-1 text-xs font-bold text-[#7D828A]">
          SKU: {product.sku}
        </span>
      </div>

      {isOutOfStock && (
        <div className="flex flex-col gap-4 rounded-[24px] border border-[#F2B544]/60 bg-[#FDF3D8] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <GigiMascot variant="empty" size={64} className="shrink-0" />
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                {t('detail_out_of_stock_badge')}
              </span>
              <h2 className="text-lg font-extrabold text-[#23272D]">
                {t('detail_out_of_stock_title')}
              </h2>
              <p className="text-xs font-medium text-[#7A5300] sm:text-sm">
                {t('detail_out_of_stock_desc')}
              </p>
            </div>
          </div>
          <Link
            href="/goi-y-qua"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#D95D4C]"
          >
            <SparkleIcon size={14} />
            <span>{t('cta_ai_matching')}</span>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <ProductGalleryColumn
          product={product}
          activeImage={activeImage}
          gallery={gallery}
          merchantLabel={merchantLabel}
          discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
          isOutOfStock={isOutOfStock}
          onSelectImage={(url) => {
            setPickedImageState({ productId: product.id, url });
          }}
        />
        <ProductDecisionCard
          product={product}
          recipients={recipients}
          selectedRecipientId={selectedRecipientId}
          isWishlisted={wishedProductIds.includes(product.id)}
          isOutOfStock={isOutOfStock}
          clickingBuy={clickingBuy}
          buyButtonLabel={buyButtonLabel}
          feedbackNotice={feedbackNotice}
          onSaveWishlist={(recipientId) => {
            void handleSaveWishlist(recipientId);
          }}
          onOpenAffiliateBuy={() => {
            void handleOpenAffiliateBuy();
          }}
        />
      </div>

      <ProductRelatedSection
        isOutOfStock={isOutOfStock}
        items={relatedProducts}
        wishedProductIds={wishedProductIds}
        onToggleWishlist={(item) => {
          void dispatch(
            saveCatalogWishlistItem({
              userId,
              productId: item.id,
              productName: item.name,
              price: item.price,
            }),
          );
        }}
      />

      <div className="fixed right-0 bottom-16 left-0 z-30 flex items-center justify-between gap-3 border-t border-[#ECE6DA] bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md lg:hidden">
        <div>
          <p className="text-[11px] font-semibold text-[#7D828A]">{merchantLabel}</p>
          <p className="text-lg font-black text-[#EF6B5B]">{formatCurrencyVnd(product.price)}</p>
        </div>
        <button
          type="button"
          disabled={isOutOfStock || clickingBuy}
          onClick={() => {
            void handleOpenAffiliateBuy();
          }}
          className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 text-xs font-extrabold text-white disabled:bg-[#F3EFE6] disabled:text-[#7D828A]"
        >
          <span>{buyButtonLabel}</span>
        </button>
      </div>
    </div>
  );
};
