'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GiftIcon } from '@/components/icons';
import { EmptyState } from '@/components/ui';
import { normalizeApiError } from '@/libs/AxiosClient';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { wishlistApi } from '../services/wishlistApi';
import type { PublicWishlist } from '../types';
import { formatMerchantName } from '../utils/wishlistPrice';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; wishlist: PublicWishlist }
  | { status: 'not_shared' }
  | { status: 'error'; message: string };

/**
 * Trang wishlist công khai `/w/{token}` (FR-15): khách xem không cần đăng nhập và bấm mua.
 *
 * @param props - Token chia sẻ lấy từ URL.
 * @returns Nội dung trang công khai.
 */
export const PublicWishlistView = (props: { token: string }) => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      try {
        const wishlist = await wishlistApi.getPublic(props.token);
        if (isActive) {
          setState({ status: 'ready', wishlist });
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
    return <div className="h-[320px] animate-pulse rounded-[28px] bg-[#F3EFE6]" />;
  }

  if (state.status === 'not_shared' || state.status === 'error') {
    return (
      <EmptyState
        title={
          state.status === 'not_shared'
            ? 'Wishlist không còn được chia sẻ'
            : 'Không tải được wishlist'
        }
        description={
          state.status === 'not_shared'
            ? 'Link này đã bị tắt hoặc không tồn tại. Hãy hỏi lại người gửi link mới nhé.'
            : state.message
        }
        extraContent={
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#EF6B5B] px-6 py-3 font-bold text-white shadow-md hover:bg-[#D95D4C]"
          >
            Về GiftMatch
          </Link>
        }
      />
    );
  }

  const { wishlist } = state;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm font-semibold text-[#D95D4C]">{`Wishlist của ${wishlist.ownerName}`}</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#23272D] sm:text-3xl">
          {wishlist.publicTitle ?? 'Những món quà mình đang mong'}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#7D828A]">
          Chọn một món và mua trực tiếp trên sàn để tặng nhé.
        </p>
      </header>

      {wishlist.items.length === 0 ? (
        <EmptyState
          title="Wishlist chưa có món nào"
          description="Chủ wishlist chưa thêm món quà nào. Quay lại sau nhé!"
        />
      ) : (
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.items.map((item) => {
            const merchantName = formatMerchantName(item.merchantSource) ?? 'sàn';
            return (
              <li
                key={item.productId}
                className="flex flex-col overflow-hidden rounded-[24px] border border-[#ECE6DA] bg-white shadow-[0_4px_20px_rgba(28,31,38,0.04)]"
              >
                <div className="relative flex h-[196px] items-center justify-center bg-[#FCF9F2]">
                  {item.thumbnailUrl ? (
                    <Image
                      src={item.thumbnailUrl}
                      alt={item.productName}
                      fill
                      sizes="(max-width: 768px) 100vw, 360px"
                      className="object-cover object-center"
                      unoptimized
                    />
                  ) : (
                    <GiftIcon size={48} className="stroke-[1.5] text-[#7D828A] opacity-70" />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h2 className="line-clamp-2 min-h-[44px] text-[15px] leading-[22px] font-bold text-[#23272D]">
                    {item.productName}
                  </h2>
                  <span className="text-xl font-extrabold text-[#23272D] tabular-nums">
                    {formatCurrencyVnd(item.currentPrice)}
                  </span>
                  {item.affiliateUrl ? (
                    <a
                      href={item.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="mt-auto inline-flex h-11 items-center justify-center rounded-full bg-[#EF6B5B] px-5 text-sm font-bold text-white hover:bg-[#D95D4C]"
                    >
                      {`Mua trên ${merchantName}`}
                    </a>
                  ) : (
                    <span className="mt-auto text-xs font-medium text-[#7D828A]">
                      Tạm thời chưa có link mua.
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
