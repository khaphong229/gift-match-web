'use client';

import { useState } from 'react';
import { ShareIcon } from '@/components/icons';
import { Button, toast } from '@/components/ui';
import type { WishlistShareStatus } from '../types';

/**
 * Bảng bật / tắt chia sẻ wishlist công khai (FR-14) và sao chép link `/w/{token}`.
 *
 * @param props - Trạng thái chia sẻ hiện tại và các hàm bật / tắt.
 * @returns Khối điều khiển chia sẻ.
 */
export const WishlistSharePanel = (props: {
  share: WishlistShareStatus;
  isUpdating: boolean;
  onEnable: (publicTitle?: string) => Promise<void>;
  onDisable: () => Promise<void>;
}) => {
  const [publicTitle, setPublicTitle] = useState(props.share.publicTitle ?? '');

  const copyLink = async () => {
    if (!props.share.shareUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(props.share.shareUrl);
      toast.success('Đã sao chép link');
    } catch {
      toast.error('Không sao chép được', { message: 'Hãy chọn link và sao chép thủ công.' });
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-[0_4px_20px_rgba(28,31,38,0.04)] sm:p-6">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDE8E1] text-[#D95D4C]">
          <ShareIcon size={18} />
        </span>
        <div>
          <h2 className="text-base font-bold text-[#23272D] sm:text-lg">Chia sẻ wishlist</h2>
          <p className="text-sm font-medium text-[#7D828A]">
            {props.share.isActive
              ? 'Ai có link đều xem được danh sách này mà không cần đăng nhập.'
              : 'Đang ở chế độ riêng tư. Bật chia sẻ để gửi link cho bạn bè, người thân.'}
          </p>
        </div>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold text-[#23272D]">
        Tiêu đề hiển thị (tùy chọn)
        <input
          type="text"
          value={publicTitle}
          maxLength={150}
          placeholder="Ví dụ: Sinh nhật tháng 12 của mình"
          onChange={(event) => {
            setPublicTitle(event.target.value);
          }}
          className="h-11 rounded-xl border border-[#ECE6DA] px-3.5 text-sm font-medium text-[#23272D] outline-none focus:border-[#EF6B5B]"
        />
      </label>

      {props.share.isActive && props.share.shareUrl ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              readOnly
              value={props.share.shareUrl}
              aria-label="Link chia sẻ wishlist"
              onFocus={(event) => {
                event.target.select();
              }}
              className="h-11 flex-1 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 text-sm font-medium text-[#23272D]"
            />
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                void copyLink();
              }}
            >
              Sao chép link
            </Button>
          </div>
          <p className="text-xs font-medium text-[#7D828A]">
            {`Đã có ${props.share.viewCount} lượt xem.`}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {props.share.isActive ? (
          <>
            <Button
              variant="secondary"
              size="sm"
              isLoading={props.isUpdating}
              onClick={() => {
                void props.onEnable(publicTitle);
              }}
            >
              Lưu tiêu đề và tạo link mới
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={props.isUpdating}
              onClick={() => {
                void props.onDisable();
              }}
            >
              Tắt chia sẻ
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            size="sm"
            isLoading={props.isUpdating}
            onClick={() => {
              void props.onEnable(publicTitle);
            }}
          >
            Bật chia sẻ
          </Button>
        )}
      </div>
    </section>
  );
};
