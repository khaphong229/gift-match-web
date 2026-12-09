/**
 * Màn hình Chi tiết Sản phẩm & Click Affiliate (/kho-qua/[id] & /products/[id] — M03, Figma 10:3100).
 *
 * Bố cục 2 cột trong thẻ trắng thống nhất: Cột trái ảnh & thumbnail, cột phải thông tin giá, ý nghĩa, mô tả & 2 nút CTA ngang.
 */

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon, GiftIcon, GigiMascot, SparkleIcon, StarIcon } from '@/components/icons';
import { BackButton, Badge, ProductCard, SaveActionButton, toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SaveForRecipientModal } from '@/features/recipient/components/SaveForRecipientModal';
import { useProductRecipientGifts } from '@/features/recipient/hooks/useProductRecipientGifts';
import type { Recipient } from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  fetchCatalogProductDetail,
  fetchUserCatalogContext,
  removeCatalogWishlistItem,
  saveCatalogWishlistItem,
  triggerAffiliateClick,
} from '../slices/catalogSlice';
import type { CatalogProductItem } from '../types';
import {
  computeDiscountPercent,
  formatMerchantDisplayName,
  isSafeHttpsUrl,
  normalizeProductImageSrc,
  openMarketplaceProductUrl,
  resolveMarketplaceProductUrl,
} from '../utils/catalogHelpers';
import { createCatalogTranslator } from '../utils/catalogText';

const t = createCatalogTranslator('Catalog');

const ProductNotFoundState = (props: { title: string; description: string; backLabel: string }) => (
  <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 px-4 py-16 text-center">
    <GigiMascot variant="empty" size={120} />
    <h1 className="text-2xl font-extrabold text-gm-ink">{props.title}</h1>
    <p className="text-sm font-medium text-gm-ink-muted">{props.description}</p>
    <Link
      href="/kho-qua"
      className="rounded-full bg-gm-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-gm-primary-hover"
    >
      {props.backLabel}
    </Link>
  </div>
);

const ProductGalleryBox = (props: {
  product: CatalogProductItem;
  activeImage: string;
  gallery: string[];
  isOutOfStock: boolean;
  onSelectImage: (url: string) => void;
}) => {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const normalizedActive = normalizeProductImageSrc(props.activeImage);
  const showActive = normalizedActive.length > 0 && !failedUrls.includes(normalizedActive);

  const markUrlFailed = (url: string) => {
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  return (
    <div className="flex flex-col gap-3 lg:col-span-5">
      <div className="relative h-[320px] w-full overflow-hidden rounded-[16px] bg-gm-canvas sm:h-[420px]">
        {showActive ? (
          <Image
            src={normalizedActive}
            alt={props.product.name}
            fill
            sizes="(max-width: 1024px) 100vw, 480px"
            referrerPolicy="no-referrer"
            className={`object-cover object-center ${props.isOutOfStock ? 'opacity-70 grayscale-[35%]' : ''}`}
            unoptimized
            onError={() => {
              markUrlFailed(normalizedActive);
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gm-ink-muted">
            <GiftIcon size={64} />
          </div>
        )}
      </div>

      {props.gallery.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {props.gallery.map((imgUrl, idx) => {
            const normalizedThumb = normalizeProductImageSrc(imgUrl);
            const thumbFailed =
              normalizedThumb.length === 0 || failedUrls.includes(normalizedThumb);
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => {
                  props.onSelectImage(imgUrl);
                }}
                className={`relative h-[84px] w-[84px] shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-gm-canvas transition-all ${
                  props.activeImage === imgUrl
                    ? 'border-gm-primary shadow-xs'
                    : 'border-gm-outline opacity-75 hover:opacity-100'
                }`}
              >
                {thumbFailed ? (
                  <div className="flex h-full w-full items-center justify-center text-gm-ink-muted">
                    <GiftIcon size={24} />
                  </div>
                ) : (
                  <Image
                    src={normalizedThumb}
                    alt={`${props.product.name} ${idx + 1}`}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    unoptimized
                    onError={() => {
                      markUrlFailed(normalizedThumb);
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const ProductInfoColumn = (props: {
  product: CatalogProductItem;
  merchantLabel: string;
  discountPercent?: number;
  savedRecipients: Recipient[];
  isWishlisted: boolean;
  isOutOfStock: boolean;
  clickingBuy: boolean;
  buyButtonLabel: string;
  onToggleWishlist: () => void;
  onOpenSaveForRecipient: () => void;
  onOpenAffiliateBuy: () => void;
}) => {
  const descriptionLines = (props.product.description ?? t('detail_description_fallback'))
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return (
    <div className="flex flex-col gap-3.5 lg:col-span-7">
      <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-gm-ink sm:text-[28px] sm:leading-[36px]">
        {props.product.name}
      </h1>

      {/* Hàng giá + badge giảm giá */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-3xl font-extrabold text-gm-ink tabular-nums">
          {formatCurrencyVnd(props.product.price)}
        </span>
        {props.product.originalPrice && props.product.originalPrice > props.product.price ? (
          <span className="text-base font-medium text-gm-ink-muted tabular-nums line-through">
            {formatCurrencyVnd(props.product.originalPrice)}
          </span>
        ) : null}
        {props.discountPercent && props.discountPercent > 0 ? (
          <Badge variant="discount">-{props.discountPercent}%</Badge>
        ) : null}
      </div>

      {/* Dòng thông tin sàn TMĐT, đánh giá & lượt click */}
      <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-gm-ink-secondary">
        <span>{props.merchantLabel}</span>
        <span>•</span>
        <span className="inline-flex items-center gap-1 font-semibold text-gm-ink tabular-nums">
          <span>{props.product.rating.toFixed(1)}</span>
          <StarIcon size={14} className="shrink-0 fill-current text-gm-coin" />
        </span>
        <span>({props.product.reviewCount} đánh giá)</span>
        <span>•</span>
        <span>{props.product.clickCount.toLocaleString('vi-VN')} lượt mở mua</span>
      </div>

      {/* Hộp Ý nghĩa món quà nền hồng nhạt chuẩn Figma 10:3160 */}
      <div className="flex flex-col gap-1.5 rounded-[16px] border border-gm-primary/40 bg-gm-primary-soft px-[18px] py-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-gm-primary-ink">
          <SparkleIcon size={14} />
          <span>Ý nghĩa món quà</span>
        </div>
        <p className="font-serif text-sm leading-relaxed text-gm-ink italic">
          “{props.product.customMeaningText}”
        </p>
      </div>

      {/* Điểm nổi bật / mô tả sản phẩm */}
      <div className="space-y-1.5 text-sm leading-relaxed text-gm-ink-secondary">
        {descriptionLines.map((line, index) => (
          <p key={`${index}-${line.slice(0, 16)}`}>
            {line.startsWith('•') || line.startsWith('-') ? line : `• ${line}`}
          </p>
        ))}
      </div>

      {/* Thẻ tag liên quan */}
      {props.product.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {props.product.tags.slice(0, 6).map((tag) => (
            <Link
              key={tag.id}
              href={`/kho-qua?tag=${encodeURIComponent(tag.slug)}`}
              className="inline-flex min-h-9 items-center rounded-full border border-gm-outline bg-gm-canvas px-3 py-1 text-xs font-semibold text-gm-ink-secondary transition-colors hover:border-gm-primary hover:text-gm-primary-ink"
            >
              #{tag.name}
            </Link>
          ))}
        </div>
      )}

      {props.savedRecipients.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-gm-ink-muted">
          <span>Đã lưu cho:</span>
          {props.savedRecipients.map((recipient) => (
            <Link
              key={recipient.id}
              href={`/nguoi-nhan/${recipient.id}?tab=da-luu`}
              className="rounded-full border border-gm-success bg-gm-success-soft px-2.5 py-0.5 font-bold text-gm-success transition-colors hover:bg-gm-success hover:text-white"
            >
              {recipient.name}
            </Link>
          ))}
        </div>
      )}

      {/* Hàng nút CTA: Mua, Lưu để tặng, Danh sách ước (Figma 222:6844) */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          disabled={props.isOutOfStock || props.clickingBuy}
          onClick={props.onOpenAffiliateBuy}
          className="inline-flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gm-primary px-7 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover disabled:cursor-not-allowed disabled:bg-gm-disabled disabled:text-gm-disabled-ink"
        >
          <span>{props.buyButtonLabel}</span>
          {!props.isOutOfStock && <ArrowRightIcon size={16} />}
        </button>

        <SaveActionButton
          kind="recipient"
          isSaved={false}
          className="h-[50px]"
          onClick={props.onOpenSaveForRecipient}
        />

        <SaveActionButton
          kind="wishlist"
          isSaved={props.isWishlisted}
          className="h-[50px]"
          onClick={props.onToggleWishlist}
        />
      </div>
    </div>
  );
};

const ProductRelatedSection = (props: {
  isOutOfStock: boolean;
  items: CatalogProductItem[];
  wishedProductIds: number[];
  onToggleWishlist: (item: CatalogProductItem) => void;
}) => {
  if (props.items.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4 pt-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[22px] leading-[30px] font-bold text-gm-ink">
          {props.isOutOfStock ? t('detail_alternatives_title') : 'Quà tặng tương tự'}
        </h2>
        <Link
          href="/kho-qua"
          className="inline-flex min-h-9 items-center py-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
        >
          Xem kho quà →
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {props.items.slice(0, 4).map((item, idx) => (
          <ProductCard
            key={item.id}
            id={String(item.id)}
            href={`/kho-qua/${item.id}`}
            title={item.name}
            price={item.price}
            originalPrice={item.originalPrice ?? undefined}
            imageUrl={item.thumbnailUrl}
            discountPercent={computeDiscountPercent(item.price, item.originalPrice)}
            meaningQuote={item.customMeaningText}
            merchantName={formatMerchantDisplayName(item.merchantSource)}
            deliveryBadge={`${item.rating.toFixed(1)} ★`}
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
  merchantLabel: string;
}): string => {
  if (options.isOutOfStock) {
    return options.outOfStockLabel;
  }
  if (options.clickingBuy) {
    return options.openingLabel;
  }
  return `Mua ngay trên ${options.merchantLabel}`;
};

/**
 * Hiển thị chi tiết sản phẩm theo bố cục Figma 10:3100, hỗ trợ lưu Wishlist và mở link Affiliate.
 *
 * @param props - Mã định danh sản phẩm từ URL params.
 * @returns Màn hình chi tiết sản phẩm chuẩn Warm-Cream & Coral.
 */
export const ProductDetailView = (props: { productId: string }) => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const product = useAppSelector((state) => state.catalog.selectedProduct);
  const relatedProducts = useAppSelector((state) => state.catalog.relatedProducts);
  const wishedProductIds = useAppSelector((state) => state.catalog.wishedProductIds);
  const detailStatus = useAppSelector((state) => state.catalog.detailStatus);
  const errorMessage = useAppSelector((state) => state.catalog.errorMessage);

  const [pickedImageState, setPickedImageState] = useState<{
    productId: number;
    url: string;
  } | null>(null);
  const [isSaveForRecipientOpen, setIsSaveForRecipientOpen] = useState(false);
  const [clickingBuy, setClickingBuy] = useState(false);

  const numericId = Number(props.productId);
  const userId = user?.id ? Number(user.id) : 1;
  const recipientGifts = useProductRecipientGifts(numericId);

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
      <div className="flex w-full flex-col gap-6">
        <div className="h-9 w-64 animate-pulse rounded-full bg-gm-surface-muted" />
        <div className="h-[520px] animate-pulse rounded-[24px] border border-gm-outline bg-white" />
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
    merchantLabel,
  });

  const handleOpenAffiliateBuy = async () => {
    if (isOutOfStock || clickingBuy) {
      return;
    }
    setClickingBuy(true);
    const result = await dispatch(
      triggerAffiliateClick({
        productId: product.id,
        sourceScreen: 'PRODUCT_DETAIL',
      }),
    );
    setClickingBuy(false);

    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (triggerAffiliateClick.fulfilled.match(result)) {
      const { redirectUrl } = result.payload;
      const targetUrl = resolveMarketplaceProductUrl({
        affiliateUrl: redirectUrl,
        merchantName: merchantLabel,
        productTitle: product.name,
      });
      if (!isSafeHttpsUrl(targetUrl)) {
        toast.error(t('detail_unsafe_url'));
        return;
      }
      openMarketplaceProductUrl({ targetUrl });
      toast.success(t('detail_affiliate_opened', { merchant: merchantLabel }));
    } else {
      toast.error(result.payload?.message ?? t('detail_affiliate_error'));
    }
  };

  const handleRemoveWishlist = async () => {
    const result = await dispatch(removeCatalogWishlistItem(product.id));
    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (removeCatalogWishlistItem.fulfilled.match(result)) {
      toast.success(t('wishlist_removed_success'));
    } else {
      toast.error(t('wishlist_remove_error'));
    }
  };

  const handleSaveWishlist = async () => {
    const result = await dispatch(
      saveCatalogWishlistItem({
        userId,
        productId: product.id,
        productName: product.name,
        price: product.price,
      }),
    );
    // oxlint-disable-next-line unicorn/prefer-regexp-test
    if (saveCatalogWishlistItem.fulfilled.match(result)) {
      toast.success(
        result.payload.alreadySaved ? t('wishlist_already_saved') : t('wishlist_saved_success'),
      );
    } else {
      toast.error(t('wishlist_save_error'));
    }
  };

  return (
    <div className="flex w-full flex-col gap-6 pb-8 lg:pb-0">
      {/* Thanh đầu trang: Nút Quay lại + Breadcrumb (Figma 10:3138) */}
      <div className="flex flex-wrap items-center gap-4">
        <BackButton fallbackHref="/kho-qua" label="Quay lại" />
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gm-ink-muted"
        >
          <Link
            href="/kho-qua"
            className="inline-flex min-h-8 items-center py-1 hover:text-gm-primary-ink"
          >
            Kho quà
          </Link>
          <span>/</span>
          {product.meanings[0] && (
            <>
              <Link
                href={`/kho-qua?meaning=${encodeURIComponent(product.meanings[0].slug)}`}
                className="inline-flex min-h-8 items-center py-1 hover:text-gm-primary-ink"
              >
                {product.meanings[0].name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="max-w-[260px] truncate text-gm-ink sm:max-w-md">{product.name}</span>
        </nav>
      </div>

      {/* Banner cảnh báo nếu sản phẩm tạm hết hàng */}
      {isOutOfStock && (
        <div className="flex flex-col gap-4 rounded-[24px] border border-gm-coin/60 bg-gm-coin-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <GigiMascot variant="empty" size={64} className="shrink-0" />
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-gm-warning px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                {t('detail_out_of_stock_badge')}
              </span>
              <h2 className="text-lg font-extrabold text-gm-ink">
                {t('detail_out_of_stock_title')}
              </h2>
              <p className="text-xs font-medium text-gm-coin-ink sm:text-sm">
                {t('detail_out_of_stock_desc')}
              </p>
            </div>
          </div>
          <Link
            href="/goi-y-qua"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gm-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-gm-primary-hover"
          >
            <SparkleIcon size={14} />
            <span>{t('cta_ai_matching')}</span>
          </Link>
        </div>
      )}

      {/* Khối thẻ chính 2 cột (Figma 10:3145) */}
      <section className="rounded-[24px] border border-gm-outline bg-white p-5 sm:p-7">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-9">
          <ProductGalleryBox
            product={product}
            activeImage={activeImage}
            gallery={gallery}
            isOutOfStock={isOutOfStock}
            onSelectImage={(url) => {
              setPickedImageState({ productId: product.id, url });
            }}
          />

          <ProductInfoColumn
            product={product}
            merchantLabel={merchantLabel}
            discountPercent={computeDiscountPercent(product.price, product.originalPrice)}
            savedRecipients={recipientGifts.savedRecipients}
            isWishlisted={wishedProductIds.includes(product.id)}
            isOutOfStock={isOutOfStock}
            clickingBuy={clickingBuy}
            buyButtonLabel={buyButtonLabel}
            onToggleWishlist={() => {
              void (wishedProductIds.includes(product.id)
                ? handleRemoveWishlist()
                : handleSaveWishlist());
            }}
            onOpenSaveForRecipient={() => {
              setIsSaveForRecipientOpen(true);
            }}
            onOpenAffiliateBuy={() => {
              void handleOpenAffiliateBuy();
            }}
          />
        </div>
      </section>

      {/* Quà tặng tương tự (Figma 10:3177) */}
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

      <SaveForRecipientModal
        isOpen={isSaveForRecipientOpen}
        product={{
          productId: product.id,
          productName: product.name,
          price: product.price,
        }}
        recipients={recipientGifts.recipients}
        status={recipientGifts.status}
        onClose={() => {
          setIsSaveForRecipientOpen(false);
        }}
        onSaved={() => {
          recipientGifts.reload();
        }}
      />

      {/* Thanh CTA cố định trên mobile (UserBottomNav ẩn trên trang chi tiết sản phẩm) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-gm-outline bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(35,39,45,0.08)] backdrop-blur-md lg:hidden">
        <div>
          <p className="text-[11px] font-semibold text-gm-ink-muted">{merchantLabel}</p>
          <p className="text-lg font-extrabold text-gm-ink tabular-nums">
            {formatCurrencyVnd(product.price)}
          </p>
        </div>
        <button
          type="button"
          disabled={isOutOfStock || clickingBuy}
          onClick={() => {
            void handleOpenAffiliateBuy();
          }}
          className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gm-primary px-4 text-xs font-bold text-white disabled:bg-gm-disabled disabled:text-gm-disabled-ink"
        >
          <span>{buyButtonLabel}</span>
        </button>
      </div>
    </div>
  );
};
