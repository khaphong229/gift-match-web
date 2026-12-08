'use client';

import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, Modal, toast } from '@/components/ui';
import type { WishlistShareStatus } from '../types';

/**
 * Hộp thoại bật/tắt chia sẻ công khai danh sách ước (`148:3776`),
 * cho phép đặt tiêu đề hiển thị, sao chép link `/w/{token}` và thu hồi link cũ.
 *
 * @param props - Trạng thái mở hộp thoại, số món quà, thông tin chia sẻ và các hàm cập nhật.
 * @returns Modal chia sẻ danh sách ước chuẩn Design System GiftMatch.
 */
export const WishlistShareModal = (props: {
  isOpen: boolean;
  itemCount: number;
  share: WishlistShareStatus;
  isUpdating: boolean;
  onClose: () => void;
  onEnable: (publicTitle?: string, options?: { rotated?: boolean }) => Promise<void>;
  onDisable: () => Promise<void>;
}) => {
  const [publicTitle, setPublicTitle] = useState(props.share.publicTitle ?? '');
  const normalizedTitle = publicTitle.trim();
  const savedTitle = (props.share.publicTitle ?? '').trim();
  const hasTitleChanged = normalizedTitle !== savedTitle;

  const handleToggleSwitch = () => {
    if (props.isUpdating) {
      return;
    }
    if (props.share.isActive) {
      void props.onDisable();
    } else {
      void props.onEnable(publicTitle);
    }
  };

  const handleCopyUrl = async () => {
    if (!props.share.shareUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(props.share.shareUrl);
      toast.success('Đã sao chép đường dẫn công khai');
    } catch {
      toast.error('Không sao chép được', { message: 'Hãy chọn link và sao chép thủ công.' });
    }
  };

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {props.share.isActive && props.share.shareUrl ? (
        <a
          href={props.share.shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-gm-primary-ink no-underline hover:underline"
        >
          <span>Xem trước trang công khai →</span>
        </a>
      ) : (
        <span className="text-xs font-medium text-gm-ink-muted">
          Bật chia sẻ để tạo đường dẫn công khai
        </span>
      )}

      <Button variant="secondary" size="md" onClick={props.onClose}>
        Đóng
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="md"
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
            <AppIcon name="share" size={18} />
          </span>
          <span>Chia sẻ danh sách ước</span>
        </span>
      }
      subtitle="Gửi link để bạn bè hoặc người thân chọn đúng món bạn thích."
      footer={footer}
    >
      <div className="flex flex-col gap-4">
        {/* Hàng công tắc bật / tắt link công khai */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-gm-outline bg-gm-canvas p-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gm-ink">Bật link chia sẻ công khai</p>
            <p className="mt-0.5 text-xs text-gm-ink-muted">
              {`Ai có đường dẫn đều xem được ${props.itemCount} món quà đã lưu · Không lộ thông tin cá nhân.`}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={props.share.isActive}
            aria-label="Bật link chia sẻ công khai"
            disabled={props.isUpdating}
            onClick={handleToggleSwitch}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              props.share.isActive ? 'bg-gm-primary' : 'bg-[#D8D3C8]'
            }`}
          >
            <span
              className={`h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                props.share.isActive ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Tiêu đề hiển thị tùy chọn (đồng bộ publicTitle của SVC-1) */}
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-gm-ink-secondary">
          Tiêu đề hiển thị (tùy chọn)
          <input
            type="text"
            value={publicTitle}
            maxLength={150}
            placeholder="Ví dụ: Quà sinh nhật tháng 12 của mình"
            onChange={(event) => {
              setPublicTitle(event.target.value);
            }}
            className="h-11 rounded-full border border-gm-outline bg-white px-4 text-sm font-medium text-gm-ink placeholder-gm-ink-muted transition-colors outline-none focus:border-gm-primary"
          />
        </label>

        {/* Đường dẫn công khai khi đang bật */}
        {props.share.isActive && props.share.shareUrl ? (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-gm-ink-secondary">Đường dẫn công khai</span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-gm-outline bg-gm-canvas px-3.5">
                <AppIcon name="link" size={16} className="shrink-0 text-gm-ink-muted" />
                <input
                  type="text"
                  readOnly
                  value={props.share.shareUrl}
                  aria-label="Đường dẫn công khai"
                  onFocus={(event) => {
                    event.target.select();
                  }}
                  className="w-full min-w-0 bg-transparent text-sm font-medium text-gm-ink outline-none"
                />
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  void handleCopyUrl();
                }}
              >
                Sao chép
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                disabled={props.isUpdating}
                onClick={() => {
                  void props.onEnable(publicTitle, { rotated: true });
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-gm-ink-muted transition-colors hover:text-gm-primary-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                <AppIcon name="refresh" size={14} />
                <span>
                  {hasTitleChanged
                    ? 'Lưu tiêu đề & tạo link mới'
                    : 'Tạo link mới (thu hồi link cũ)'}
                </span>
              </button>

              <span className="text-xs font-medium text-gm-ink-muted tabular-nums">
                {`Đã có ${props.share.viewCount} lượt xem`}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
};
