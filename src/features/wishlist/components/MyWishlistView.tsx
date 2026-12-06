'use client';

import Link from 'next/link';
import { Button, EmptyState, InlineAlert, ProductCard } from '@/components/ui';
import { useMyWishlist } from '../hooks/useMyWishlist';
import { formatMerchantName, getPriceDropPercent } from '../utils/wishlistPrice';
import { WishlistSharePanel } from './WishlistSharePanel';

/**
 * Trang wishlist của người dùng: danh sách món muốn được tặng (FR-13) và chia sẻ (FR-14).
 *
 * @returns Nội dung trang `/danh-sach-uoc`.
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

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-[340px] animate-pulse rounded-[24px] bg-[#F3EFE6]" />
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <InlineAlert variant="error" title="Không tải được wishlist" message={loadError} />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            void reload();
          }}
        >
          Thử lại
        </Button>
      </div>
    );
  }

  const hasFallbackPrice = wishlist.items.some((item) => item.priceSource === 'SNAPSHOT_FALLBACK');

  return (
    <div className="flex flex-col gap-6">
      <WishlistSharePanel
        key={wishlist.share.shareToken ?? 'private'}
        share={wishlist.share}
        isUpdating={isUpdatingShare}
        onEnable={enableShare}
        onDisable={disableShare}
      />

      {hasFallbackPrice ? (
        <InlineAlert
          variant="warning"
          title="Chưa cập nhật được giá mới"
          message="Một số món đang hiển thị giá lúc bạn lưu vì hệ thống sản phẩm tạm thời gián đoạn."
        />
      ) : null}

      {wishlist.items.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {wishlist.items.map((item, index) => {
            const dropPercent = getPriceDropPercent(item);
            return (
              <div
                key={item.id}
                className={
                  removingProductId === item.productId ? 'pointer-events-none opacity-50' : ''
                }
              >
                <ProductCard
                  id={String(item.productId)}
                  title={item.productName}
                  price={item.currentPrice}
                  originalPrice={dropPercent > 0 ? item.savedPrice : undefined}
                  discountPercent={dropPercent > 0 ? dropPercent : undefined}
                  badgeLabel={dropPercent > 0 ? 'Giảm so với lúc lưu' : undefined}
                  imageUrl={item.thumbnailUrl ?? undefined}
                  merchantName={formatMerchantName(item.merchantSource)}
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
      ) : (
        <EmptyState
          title="Danh sách wishlist đang trống"
          description="Bấm vào biểu tượng trái tim ở bất kỳ sản phẩm nào để lưu lại tại đây nhé!"
          extraContent={
            <Link
              href="/products"
              className="inline-flex items-center justify-center rounded-full bg-[#EF6B5B] px-6 py-3 font-bold text-white shadow-md hover:bg-[#D95D4C]"
            >
              Khám phá quà tặng
            </Link>
          }
        />
      )}
    </div>
  );
};
