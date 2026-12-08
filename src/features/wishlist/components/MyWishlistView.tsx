'use client';

import { useState } from 'react';
import { Badge, Button, EmptyState, InlineAlert, ProductCard } from '@/components/ui';
import { useMyWishlist } from '../hooks/useMyWishlist';
import { formatMerchantName, getPriceDropPercent } from '../utils/wishlistPrice';
import { WishlistShareBar } from './WishlistShareBar';
import { WishlistShareModal } from './WishlistShareModal';

const GRID_CLASSES = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

/**
 * Tiêu đề trang danh sách ước với số món đã lưu và các nút hành động.
 *
 * @param props - Số món đã lưu (ẩn khi chưa tải xong) và hàm mở modal chia sẻ.
 * @returns Phần đầu trang.
 */
const WishlistHeader = (props: { itemCount?: number; onOpenShare: () => void }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="text-2xl font-extrabold tracking-tight text-gm-ink sm:text-3xl">
        Danh sách ước
      </h1>
      {props.itemCount === undefined ? null : (
        <Badge variant="primary">{`${props.itemCount} món quà đã lưu`}</Badge>
      )}
    </div>
    <div className="flex gap-2">
      <Button variant="secondary" href="/kho-qua">
        Khám phá thêm
      </Button>
      <Button variant="primary" onClick={props.onOpenShare}>
        Chia sẻ công khai
      </Button>
    </div>
  </div>
);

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
  const [isShareOpen, setIsShareOpen] = useState(false);
  const openShare = () => {
    setIsShareOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <WishlistHeader onOpenShare={openShare} />
        <div className={GRID_CLASSES}>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-[340px] animate-pulse rounded-[24px] bg-[#F3EFE6]" />
          ))}
        </div>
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
      <WishlistHeader itemCount={wishlist.items.length} onOpenShare={openShare} />

      <WishlistShareBar share={wishlist.share} onOpenShare={openShare} />

      <WishlistShareModal
        isOpen={isShareOpen}
        onClose={() => {
          setIsShareOpen(false);
        }}
        share={wishlist.share}
        itemCount={wishlist.items.length}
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
        <div className={GRID_CLASSES}>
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
                  imageUrl={item.thumbnailUrl ?? undefined}
                  merchantName={formatMerchantName(item.merchantSource)}
                  isWishlisted
                  onToggleWishlist={() => {
                    void removeItem(item.productId);
                  }}
                  bgIndex={index}
                  className="h-full"
                />
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Danh sách ước đang trống"
          description="Bấm vào biểu tượng trái tim ở bất kỳ sản phẩm nào để lưu lại tại đây nhé!"
          extraContent={
            <Button variant="primary" href="/kho-qua">
              Khám phá quà tặng
            </Button>
          }
        />
      )}
    </div>
  );
};
