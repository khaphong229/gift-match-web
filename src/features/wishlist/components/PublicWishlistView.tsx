'use client';

import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, EmptyState, InitialsAvatar, ProductCard, toast } from '@/components/ui';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import {
  buildTikTokMobileDeepLink,
  openMarketplaceProductUrl,
  resolveMarketplaceProductUrl,
} from '@/features/catalog/utils/catalogHelpers';
import { normalizeApiError } from '@/libs/AxiosClient';
import { wishlistApi } from '../services/wishlistApi';
import type { PublicWishlist } from '../types';
import { enrichWishlistItemsWithCatalog } from '../utils/wishlistEnrich';
import {
  extractOwnerInitials,
  formatMerchantName,
  isSafeAffiliateUrl,
  resolveWishlistCardDiscount,
} from '../utils/wishlistPrice';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; wishlist: PublicWishlist }
  | { status: 'not_shared' }
  | { status: 'error'; message: string };

const trackPublicWishlistClick = async (productId: number): Promise<void> => {
  try {
    await catalogApi.recordAffiliateClick(productId, { sourceScreen: 'PUBLIC_WISHLIST' });
  } catch {
    // Không làm gián đoạn thao tác mở trang mua hàng khi API tracking tạm lỗi
  }
};

const copyCurrentWishlistLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Đã sao chép đường dẫn danh sách ước');
  } catch {
    toast.error('Không sao chép được', { message: 'Hãy sao chép đường dẫn trên thanh địa chỉ.' });
  }
};

/**
 * Trang wishlist công khai `/w/{token}` (Figma `148:3829`, FR-15):
 * khách xem không cần đăng nhập, mua tặng trực tiếp và có thể tạo danh sách ước riêng.
 *
 * @param props - Token chia sẻ lấy từ URL.
 * @returns Thẻ chủ sở hữu, lưới 4 cột quà tặng ẩn nút tim kèm CTA mua tặng và banner mời đăng ký.
 */
export const PublicWishlistView = (props: { token: string }) => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      try {
        const wishlist = await wishlistApi.getPublic(props.token);
        const enrichedItems = await enrichWishlistItemsWithCatalog(wishlist.items);
        if (isActive) {
          setState({ status: 'ready', wishlist: { ...wishlist, items: enrichedItems } });
        }
      } catch (error) {
        if (!isActive) {
          return;
        }
        const apiError = normalizeApiError(error);
        setState(
          apiError.status === 404
            ? { status: 'not_shared' }
            : { status: 'error', message: apiError.message },
        );
      }
    };
    void load();
    return () => {
      isActive = false;
    };
  }, [props.token]);

  if (state.status === 'loading') {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-28 animate-pulse rounded-[24px] border border-gm-outline bg-white/80" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-[420px] animate-pulse rounded-gm-card border border-gm-outline bg-white/80"
            />
          ))}
        </div>
      </div>
    );
  }

  if (state.status === 'not_shared' || state.status === 'error') {
    return (
      <EmptyState
        title={
          state.status === 'not_shared'
            ? 'Danh sách ước không còn được chia sẻ'
            : 'Không tải được danh sách ước'
        }
        description={
          state.status === 'not_shared'
            ? 'Link này đã bị tắt hoặc không tồn tại. Hãy hỏi lại người gửi link mới nhé.'
            : state.message
        }
        extraContent={
          <Button href="/" variant="primary" size="md">
            Về GiftMatch
          </Button>
        }
      />
    );
  }

  const { wishlist } = state;
  const headingTitle = wishlist.publicTitle ?? `Danh sách ước của ${wishlist.ownerName}`;
  const subtitle = wishlist.publicTitle
    ? `Chia sẻ bởi ${wishlist.ownerName} · ${wishlist.items.length} món quà yêu thích`
    : `${wishlist.items.length} món quà yêu thích được chia sẻ · Nhấn vào từng món để xem hoặc mua tặng.`;

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Thẻ chủ sở hữu công khai (Figma 148:3846) */}
      <section className="flex flex-col justify-between gap-4 rounded-[24px] border border-gm-outline bg-white p-5 shadow-gm-card-sm sm:flex-row sm:items-center sm:px-7 sm:py-5">
        <div className="flex min-w-0 items-center gap-4">
          <InitialsAvatar
            initials={extractOwnerInitials(wishlist.ownerName)}
            size="lg"
            bgColor="#FDE8E1"
            textColor="#D95D4C"
            alt={wishlist.ownerName}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-xl font-bold tracking-tight text-gm-ink sm:text-[22px]">
                {headingTitle}
              </h1>
              <Badge variant="success">Công khai · Chỉ xem</Badge>
            </div>
            <p className="mt-1 text-sm text-gm-ink-muted">{subtitle}</p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="md"
          leftIcon={<AppIcon name="copy" size={16} />}
          onClick={() => {
            void copyCurrentWishlistLink();
          }}
          className="shrink-0 self-start sm:self-center"
        >
          Sao chép link
        </Button>
      </section>

      {/* Lưới 4 cột quà tặng ẩn nút tim + nút Mua tặng gọn trong chân thẻ */}
      {wishlist.items.length === 0 ? (
        <EmptyState
          title="Danh sách ước chưa có món nào"
          description="Chủ danh sách chưa thêm món quà nào. Bạn quay lại sau nhé!"
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {wishlist.items.map((item, index) => {
            const merchantName = formatMerchantName(item.merchantSource);
            const safeUrl = isSafeAffiliateUrl(item.affiliateUrl)
              ? resolveMarketplaceProductUrl({
                  affiliateUrl: item.affiliateUrl,
                  merchantName,
                  productTitle: item.productName,
                })
              : null;
            const discount = resolveWishlistCardDiscount({
              currentPrice: item.currentPrice,
              catalogOriginalPrice: item.originalPrice,
            });
            const ratingBadge =
              typeof item.rating === 'number' && item.rating > 0
                ? `${item.rating.toFixed(1)} ★`
                : undefined;

            const footerAction = safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={(event) => {
                  void trackPublicWishlistClick(item.productId);
                  const deepLink = buildTikTokMobileDeepLink({
                    targetUrl: safeUrl,
                    userAgent: window.navigator.userAgent,
                  });
                  if (deepLink) {
                    event.preventDefault();
                    openMarketplaceProductUrl({ targetUrl: safeUrl });
                  }
                }}
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-gm-primary-soft px-4 text-xs font-bold text-gm-primary-ink no-underline transition-colors hover:bg-gm-primary hover:text-white"
              >
                {`Mua tặng trên ${merchantName ?? 'sàn'} →`}
              </a>
            ) : (
              <span className="inline-flex h-10 w-full items-center justify-center rounded-full bg-gm-surface-muted px-4 text-xs font-semibold text-gm-ink-muted">
                Chưa có link mua trực tiếp
              </span>
            );

            return (
              <ProductCard
                key={item.productId}
                id={String(item.productId)}
                href={safeUrl ?? undefined}
                onSelect={
                  safeUrl
                    ? undefined
                    : () => {
                        toast.info('Sản phẩm này tạm chưa có link mua trực tiếp.');
                      }
                }
                title={item.productName}
                price={item.currentPrice}
                originalPrice={discount.originalPrice}
                discountPercent={discount.discountPercent}
                imageUrl={item.thumbnailUrl ?? undefined}
                merchantName={merchantName}
                deliveryBadge={ratingBadge}
                meaningQuote={item.meaningQuote ?? undefined}
                hideWishlistButton
                footerAction={footerAction}
                bgIndex={index}
              />
            );
          })}
        </div>
      )}

      {/* Banner mời khách tạo wishlist riêng (Figma 148:3967, bỏ copy lặp bảo mật) */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-[24px] border border-gm-primary/20 bg-gm-primary-soft px-6 py-5 sm:flex-row sm:items-center sm:px-7">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-gm-primary shadow-xs">
            <AppIcon name="gift" size={22} />
          </span>
          <div>
            <h2 className="text-[15px] font-bold text-gm-ink">
              Muốn tạo danh sách ước của riêng bạn?
            </h2>
            <p className="mt-0.5 text-[13px] text-gm-ink-secondary">
              Lưu sẵn những món bạn thích để bạn bè và người thân luôn tặng đúng ý.
            </p>
          </div>
        </div>

        <Button href="/dang-ky" variant="primary" size="md" className="shrink-0">
          Tạo wishlist miễn phí
        </Button>
      </section>
    </div>
  );
};
