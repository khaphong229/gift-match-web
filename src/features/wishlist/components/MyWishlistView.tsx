'use client';

import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, EmptyState, InlineAlert, ProductCard } from '@/components/ui';
import { useMyWishlist } from '../hooks/useMyWishlist';
import { formatMerchantName, resolveWishlistCardDiscount } from '../utils/wishlistPrice';
import { WishlistPublicShareBar } from './WishlistPublicShareBar';
import { WishlistShareModal } from './WishlistShareModal';

/**
 * Trang Danh sách ước của người dùng (`/danh-sach-uoc`, Figma `10:3279` + Modal `148:3776`).
 *
 * @returns Header 1 hàng gọn, thanh trạng thái công khai (khi bật) và lưới 4 cột thẻ quà.
 */
export const MyWishlistView = () => {
  const {
    wishlist,
    isLoading,
    loadError,
    removingProductId,
    isUpdatingShare,
    reload,
    removeItem,
    enableShare,
    disableShare,
  } = useMyWishlist();

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const hasFallbackPrice = wishlist.items.some((item) => item.priceSource === 'SNAPSHOT_FALLBACK');
  const itemCount = wishlist.items.length;

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="h-[400px] animate-pulse rounded-gm-card border border-gm-outline bg-white/80"
            />
          ))}
        </div>
      );
    }

    if (loadError) {
      return (
        <InlineAlert
          variant="error"
          title="Không tải được danh sách ước"
          message={loadError}
          actionLabel="Thử lại"
          onActionClick={() => {
            void reload();
          }}
        />
      );
    }

    if (itemCount === 0) {
      return (
        <EmptyState
          title="Danh sách ước đang trống"
          description="Bấm vào biểu tượng trái tim ở bất kỳ món quà nào để lưu lại và chia sẻ cho người thân nhé."
          extraContent={
            <Button href="/kho-qua" variant="primary" size="md">
              Khám phá kho quà
            </Button>
          }
        />
      );
    }

    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {wishlist.items.map((item, index) => {
          const discount = resolveWishlistCardDiscount({
            currentPrice: item.currentPrice,
            savedPrice: item.savedPrice,
            priceDrop: item.priceDrop,
            catalogOriginalPrice: item.originalPrice,
          });
          const ratingBadge =
            typeof item.rating === 'number' && item.rating > 0
              ? `${item.rating.toFixed(1)} ★`
              : undefined;

          return (
            <div
              key={item.id}
              className={
                removingProductId === item.productId ? 'pointer-events-none opacity-50' : ''
              }
            >
              <ProductCard
                id={String(item.productId)}
                href={`/kho-qua/${item.productId}`}
                title={item.productName}
                price={item.currentPrice}
                originalPrice={discount.originalPrice}
                discountPercent={discount.discountPercent}
                badgeLabel={discount.badgeLabel}
                imageUrl={item.thumbnailUrl ?? undefined}
                merchantName={formatMerchantName(item.merchantSource)}
                deliveryBadge={ratingBadge}
                meaningQuote={item.meaningQuote ?? undefined}
                isWishlisted
                onToggleWishlist={() => {
                  void removeItem(item.productId);
                }}
                bgIndex={index}
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        {/* Header 1 hàng gọn theo Figma 10:3317 */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-gm-ink sm:text-[28px] sm:leading-9">
              Danh sách ước
            </h1>
            {!isLoading && itemCount > 0 && (
              <Badge variant="primary">{`${itemCount} món quà đã lưu`}</Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button href="/kho-qua" variant="secondary" size="md">
              Khám phá thêm
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<AppIcon name="share" size={16} />}
              onClick={() => {
                setIsShareModalOpen(true);
              }}
            >
              Chia sẻ công khai
            </Button>
          </div>
        </header>

        {/* Thanh trạng thái 1 dòng chỉ hiện khi đang bật link công khai */}
        <WishlistPublicShareBar share={wishlist.share} />

        {hasFallbackPrice ? (
          <InlineAlert
            variant="warning"
            title="Chưa cập nhật được giá mới"
            message="Một số món đang hiển thị giá lúc bạn lưu vì hệ thống sản phẩm tạm thời gián đoạn."
          />
        ) : null}

        {renderBody()}
      </div>

      <WishlistShareModal
        key={`${wishlist.share.shareToken ?? 'private'}-${isShareModalOpen ? 'open' : 'closed'}`}
        isOpen={isShareModalOpen}
        itemCount={itemCount}
        share={wishlist.share}
        isUpdating={isUpdatingShare}
        onClose={() => {
          setIsShareModalOpen(false);
        }}
        onEnable={enableShare}
        onDisable={disableShare}
      />
    </>
  );
};
