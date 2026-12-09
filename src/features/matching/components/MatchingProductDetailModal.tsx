'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ArrowRightIcon, CheckIcon, GiftIcon, StarIcon } from '@/components/icons';
import { Button, Modal, SaveActionButton } from '@/components/ui';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import {
  normalizeProductImageSrc,
  openMarketplaceProductUrl,
  resolveMarketplaceProductUrl,
} from '@/features/catalog/utils/catalogHelpers';
import { SaveForRecipientModal } from '@/features/recipient/components/SaveForRecipientModal';
import { useProductRecipientGifts } from '@/features/recipient/hooks/useProductRecipientGifts';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { GiftProduct } from '../types';

export type MatchingProductDetailModalProps = {
  product: GiftProduct | null;
  onClose: () => void;
  onToggleWishlist: (productId: string, currentWishlisted?: boolean) => void;
};

const ProductDetailSummary = (props: { product: GiftProduct }) => {
  const { product } = props;
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  let rawGallery: string[] = [];
  if (product.images && product.images.length > 0) {
    rawGallery = product.images;
  } else if (product.imageUrl) {
    rawGallery = [product.imageUrl];
  }
  const gallery = rawGallery
    .map((img) => normalizeProductImageSrc(img))
    .filter((img) => img.length > 0);
  const resolvedImageSrc =
    selectedImage && gallery.includes(selectedImage)
      ? selectedImage
      : (gallery[0] ?? normalizeProductImageSrc(product.imageUrl));
  const showImage = resolvedImageSrc.length > 0 && !failedUrls.includes(resolvedImageSrc);
  const hasDiscount = Boolean(product.discountPercent && product.discountPercent > 0);
  const hasOriginalPrice = Boolean(product.originalPrice && product.originalPrice > product.price);

  const markUrlFailed = (url: string) => {
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-start">
      {/* Khung ảnh canvas vuông + dải thumbnail nhiều ảnh giống ProductDetailView */}
      <div className="flex flex-col gap-2.5 sm:col-span-5">
        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[16px] bg-gm-canvas">
          {showImage ? (
            <Image
              src={resolvedImageSrc}
              alt={product.title}
              fill
              sizes="(max-width: 640px) 100vw, 260px"
              referrerPolicy="no-referrer"
              className="object-cover object-center"
              unoptimized
              onError={() => {
                markUrlFailed(resolvedImageSrc);
              }}
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-gm-ink-muted">
              <GiftIcon size={64} className="stroke-[1.5] opacity-80" />
            </div>
          )}
        </div>

        {gallery.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {gallery.slice(0, 6).map((imgUrl, idx) => {
              const thumbFailed = failedUrls.includes(imgUrl);
              return (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedImage(imgUrl);
                  }}
                  className={`relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 bg-gm-canvas transition-all ${
                    resolvedImageSrc === imgUrl
                      ? 'border-gm-primary shadow-xs'
                      : 'border-gm-outline opacity-75 hover:opacity-100'
                  }`}
                >
                  {thumbFailed ? (
                    <div className="flex h-full w-full items-center justify-center text-gm-ink-muted">
                      <GiftIcon size={18} />
                    </div>
                  ) : (
                    <Image
                      src={imgUrl}
                      alt={`${product.title} ${idx + 1}`}
                      fill
                      referrerPolicy="no-referrer"
                      className="object-cover"
                      unoptimized
                      onError={() => {
                        markUrlFailed(imgUrl);
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Thông tin chính */}
      <div className="flex flex-col gap-3 sm:col-span-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-[26px] items-center rounded-full border border-gm-outline bg-gm-coin-soft px-2.5 text-xs font-bold text-gm-ink tabular-nums">
            {product.matchScore.toFixed(1)} /10
          </span>
        </div>

        <h2 className="text-[22px] leading-[30px] font-bold text-gm-ink">{product.title}</h2>

        {/* Giá + badge giảm giá hồng nhạt giống Figma 11:2365 */}
        <div className="flex items-center gap-2.5">
          <span className="text-[28px] leading-[36px] font-extrabold text-gm-ink tabular-nums">
            {formatCurrencyVnd(product.price)}
          </span>
          {hasDiscount && (
            <span className="inline-flex h-[26px] items-center rounded-full bg-gm-primary-soft px-2.5 text-xs font-bold text-gm-primary-ink tabular-nums">
              -{product.discountPercent}%
            </span>
          )}
          {hasOriginalPrice && product.originalPrice && (
            <span className="text-sm font-medium text-gm-ink-muted tabular-nums line-through">
              {formatCurrencyVnd(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Sàn · Đánh giá · Giao hàng */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gm-ink-muted">
          <span>{product.merchantName}</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1 font-semibold text-gm-ink tabular-nums">
            <span>{product.rating ?? 4.9}</span>
            <StarIcon size={13} className="shrink-0 fill-current text-gm-coin" />
          </span>
          {!product.deliveryBadge?.includes('★') && (
            <>
              <span>•</span>
              <span>{product.deliveryBadge ?? 'Giao nhanh 24h'}</span>
            </>
          )}
        </div>

        {/* Ý nghĩa món quà Lora italic blush box giống Figma 11:2370 */}
        {product.meaningQuote && (
          <div className="rounded-[12px] bg-gm-primary-soft px-3.5 py-3">
            <p className="font-serif text-[13px] leading-[20px] text-gm-ink italic">
              {product.meaningQuote}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const ProductMatchReasonsSection = ({ product }: { product: GiftProduct }) => {
  const reasons =
    product.matchReasons && product.matchReasons.length > 0
      ? product.matchReasons
      : [
          'Khớp với mức ngân sách, dịp tặng và sở thích đã lựa chọn.',
          `Sản phẩm có độ uy tín cao trên ${product.merchantName} với nhiều đánh giá tích cực.`,
        ];

  return (
    <div className="flex flex-col gap-3 border-t border-gm-outline pt-5">
      <h3 className="text-xs font-bold tracking-wider text-gm-ink uppercase">
        Vì sao GiGi chọn món quà này?
      </h3>
      <ul className="flex flex-col gap-2">
        {reasons.map((reason) => (
          <li
            key={reason}
            className="flex items-start gap-2.5 text-xs leading-relaxed text-gm-ink-secondary"
          >
            <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-gm-primary-soft text-gm-primary-ink">
              <CheckIcon size={11} strokeWidth={2.8} />
            </span>
            <span>{reason}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const MatchingProductDetailContent = (props: {
  product: GiftProduct;
  onClose: () => void;
  onToggleWishlist: MatchingProductDetailModalProps['onToggleWishlist'];
}) => {
  const [isSaveForRecipientOpen, setIsSaveForRecipientOpen] = useState(false);
  const [openingBuy, setOpeningBuy] = useState(false);
  const productId = Number(props.product.id);
  const recipientGifts = useProductRecipientGifts(productId);
  const canSaveForRecipient = Number.isInteger(productId) && productId > 0;

  const fallbackBuyUrl = resolveMarketplaceProductUrl({
    affiliateUrl: props.product.affiliateUrl,
    merchantName: props.product.merchantName,
    productTitle: props.product.title,
  });

  const handleOpenBuy = async () => {
    if (openingBuy) {
      return;
    }
    if (!canSaveForRecipient) {
      openMarketplaceProductUrl({ targetUrl: fallbackBuyUrl });
      return;
    }
    setOpeningBuy(true);
    try {
      const clickResult = await catalogApi.recordAffiliateClick(productId, {
        sourceScreen: 'GIFT_MATCHING',
      });
      const resolvedUrl = resolveMarketplaceProductUrl({
        affiliateUrl: clickResult.redirectUrl,
        merchantName: props.product.merchantName,
        productTitle: props.product.title,
      });
      openMarketplaceProductUrl({ targetUrl: resolvedUrl });
    } catch {
      openMarketplaceProductUrl({ targetUrl: fallbackBuyUrl });
    } finally {
      setOpeningBuy(false);
    }
  };

  if (isSaveForRecipientOpen) {
    return (
      <SaveForRecipientModal
        isOpen
        product={{
          productId,
          productName: props.product.title,
          price: props.product.price,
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
    );
  }

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="lg"
      footer={
        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-3">
          <div
            className={`grid w-full gap-2 sm:contents ${canSaveForRecipient ? 'grid-cols-2' : 'grid-cols-1'}`}
          >
            {canSaveForRecipient && (
              <SaveActionButton
                kind="recipient"
                isSaved={recipientGifts.savedRecipients.length > 0}
                className="w-full justify-center sm:w-auto"
                onClick={() => {
                  setIsSaveForRecipientOpen(true);
                }}
              />
            )}

            <SaveActionButton
              kind="wishlist"
              isSaved={Boolean(props.product.isWishlisted)}
              className="w-full justify-center sm:w-auto"
              onClick={() => {
                props.onToggleWishlist(props.product.id, props.product.isWishlisted);
              }}
            />
          </div>

          <Button
            variant="primary"
            size="md"
            fullWidth
            className="sm:w-auto!"
            isLoading={openingBuy}
            rightIcon={<ArrowRightIcon size={15} strokeWidth={2.4} />}
            onClick={() => {
              void handleOpenBuy();
            }}
          >
            Xem trên {props.product.merchantName}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <ProductDetailSummary product={props.product} />
        <ProductMatchReasonsSection product={props.product} />
      </div>
    </Modal>
  );
};

export const MatchingProductDetailModal = (props: MatchingProductDetailModalProps) => {
  if (!props.product) {
    return null;
  }

  return (
    <MatchingProductDetailContent
      key={props.product.id}
      product={props.product}
      onClose={props.onClose}
      onToggleWishlist={props.onToggleWishlist}
    />
  );
};
