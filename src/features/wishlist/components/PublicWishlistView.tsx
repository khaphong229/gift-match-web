'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GiftIcon } from '@/components/icons';
import { Badge, Button, EmptyState, InitialsAvatar, ProductCard } from '@/components/ui';
import { normalizeApiError } from '@/libs/AxiosClient';
import { wishlistApi } from '../services/wishlistApi';
import type { PublicWishlist } from '../types';
import { copyShareLink } from '../utils/copyShareLink';
import { formatMerchantName } from '../utils/wishlistPrice';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; wishlist: PublicWishlist }
  | { status: 'not_shared' }
  | { status: 'error'; message: string };

const copyCurrentWishlistLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Đã sao chép đường dẫn danh sách ước');
  } catch {
    toast.error('Không sao chép được', { message: 'Hãy sao chép đường dẫn trên thanh địa chỉ.' });
  }
};

/**
 * Chữ viết tắt từ tên hiển thị: chữ đầu của từ đầu và từ cuối.
 *
 * @param name - Tên hiển thị của chủ wishlist.
 * @returns Tối đa hai chữ cái viết hoa.
 */
const getInitials = (name: string) => {
  const words = name.trim().split(/\s+/u);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
};

/**
 * Thẻ đầu trang công khai: chủ wishlist, nhãn chỉ xem và nút sao chép link.
 *
 * @param props - Tên chủ wishlist và số món được chia sẻ.
 * @returns Thẻ đầu trang.
 */
const PublicWishlistHeader = (props: { ownerName: string; itemCount: number }) => (
  <header className="flex flex-col gap-4 rounded-gm-card border border-gm-outline bg-gm-surface p-5 shadow-gm-card-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
    <div className="flex items-center gap-4">
      <InitialsAvatar
        initials={getInitials(props.ownerName)}
        size="lg"
        bgColor="#FDE8E1"
        textColor="#D95D4C"
      />
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-extrabold tracking-tight text-gm-ink sm:text-2xl">
            {`Danh sách ước của ${props.ownerName}`}
          </h1>
          <Badge variant="success" className="border border-gm-success/30">
            Công khai · Chỉ xem
          </Badge>
        </div>
        <p className="text-sm text-gm-ink-muted">
          {`${props.itemCount} món quà yêu thích được chia sẻ · Nhấn vào từng món để xem chi tiết hoặc mua tặng.`}
        </p>
      </div>
    </div>
    <Button
      variant="secondary"
      className="self-start sm:self-center"
      onClick={() => {
        void copyShareLink(window.location.href);
      }}
    >
      Sao chép link
    </Button>
  </header>
);

/**
 * Banner mời khách tạo danh sách ước của riêng mình.
 *
 * @returns Banner đăng ký cuối trang công khai.
 */
const PublicWishlistSignUpBanner = () => (
  <section className="flex flex-col gap-4 rounded-gm-card bg-gm-primary-soft p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
    <div className="flex items-start gap-3">
      <GiftIcon size={20} className="mt-0.5 shrink-0 text-gm-primary" />
      <div>
        <p className="text-base font-bold text-gm-ink">Muốn tạo danh sách ước của riêng bạn?</p>
        <p className="text-sm text-gm-ink-secondary">
          Trang công khai chỉ hiển thị các món quà được chia sẻ — không lộ email, số dư xu, lịch
          nhắc hay hồ sơ người nhận.
        </p>
      </div>
    </div>
    <Button variant="primary" href="/dang-ky" className="self-start sm:self-center">
      Tạo wishlist miễn phí
    </Button>
  </section>
);

/**
 * Trang wishlist công khai `/w/{token}` (FR-15): khách xem không cần đăng nhập và bấm mua.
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
    <div className="flex flex-col gap-6">
      <PublicWishlistHeader ownerName={wishlist.ownerName} itemCount={wishlist.items.length} />

      {/* Lưới 4 cột quà tặng ẩn nút tim + nút Mua tặng gọn trong chân thẻ */}
      {wishlist.items.length === 0 ? (
        <EmptyState
          title="Danh sách ước chưa có món nào"
          description="Chủ danh sách chưa thêm món quà nào. Bạn quay lại sau nhé!"
        />
      ) : (
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {wishlist.items.map((item, index) => {
            const detailHref = item.affiliateUrl ?? `/kho-qua/${item.productId}`;
            return (
              <li key={item.productId} className="flex flex-col gap-3">
                <ProductCard
                  id={String(item.productId)}
                  title={item.productName}
                  price={item.currentPrice}
                  imageUrl={item.thumbnailUrl ?? undefined}
                  merchantName={formatMerchantName(item.merchantSource)}
                  href={detailHref}
                  hideWishlistButton
                  bgIndex={index}
                  className="flex-1"
                />
                <a
                  href={detailHref}
                  target={item.affiliateUrl ? '_blank' : undefined}
                  rel={item.affiliateUrl ? 'noopener noreferrer sponsored' : undefined}
                  className="inline-flex h-9 items-center justify-center rounded-full border border-gm-outline bg-gm-primary-soft px-4 text-xs font-bold text-gm-primary-ink transition-colors hover:bg-[#FAD6CB]"
                >
                  Xem chi tiết & Mua tặng →
                </a>
              </li>
            );
          })}
        </div>
      )}

      <PublicWishlistSignUpBanner />
    </div>
  );
};
