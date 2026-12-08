'use client';

import { AppIcon, ShareIcon } from '@/components/icons';
import { Button, Modal } from '@/components/ui';
import type { WishlistShareStatus } from '../types';
import { copyShareLink } from '../utils/copyShareLink';

/**
 * Modal bật / tắt link chia sẻ danh sách ước (FR-14), sao chép và tạo lại link.
 *
 * @param props - Trạng thái mở, trạng thái chia sẻ, số món và các hàm bật / tắt.
 * @returns Modal chia sẻ danh sách ước.
 */
export const WishlistShareModal = (props: {
  isOpen: boolean;
  onClose: () => void;
  share: WishlistShareStatus;
  itemCount: number;
  isUpdating: boolean;
  onEnable: (publicTitle?: string) => Promise<void>;
  onDisable: () => Promise<void>;
}) => {
  const shareUrl = props.share.isActive ? props.share.shareUrl : null;
  const enable =  async () => props.onEnable(props.share.publicTitle ?? undefined);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="md"
      title={
        <span className="flex items-center gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary">
            <ShareIcon size={20} />
          </span>
          Chia sẻ danh sách ước
        </span>
      }
      subtitle="Gửi link để bạn bè hoặc người thân chọn đúng món bạn thích."
      footer={
        <div className="flex items-center justify-between gap-3">
          {shareUrl ? (
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-gm-primary-ink hover:underline"
            >
              Xem trước trang công khai →
            </a>
          ) : (
            <span />
          )}
          <Button variant="secondary" onClick={props.onClose}>
            Đóng
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-gm-outline bg-gm-canvas px-5 py-4">
          <div>
            <p className="text-base font-bold text-gm-ink">Bật link chia sẻ công khai</p>
            <p className="text-sm text-gm-ink-muted">
              {`Ai có đường dẫn đều có thể xem ${props.itemCount} món quà đã lưu.`}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={props.share.isActive}
            aria-label="Bật link chia sẻ công khai"
            disabled={props.isUpdating}
            onClick={() => {
              void (props.share.isActive ? props.onDisable() : enable());
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:cursor-wait disabled:opacity-60 ${
              props.share.isActive ? 'bg-gm-primary' : 'bg-gm-outline'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block size-6 rounded-full bg-white shadow-md transition-transform ${
                props.share.isActive ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {shareUrl ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-gm-ink-secondary">Đường dẫn công khai</span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full border border-gm-outline px-4">
                <AppIcon name="link" size={18} className="shrink-0 text-gm-ink-muted" />
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Đường dẫn công khai"
                  onFocus={(event) => {
                    event.target.select();
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm font-medium text-gm-ink outline-none"
                />
              </label>
              <Button
                variant="primary"
                className="h-12"
                onClick={() => {
                  void copyShareLink(shareUrl);
                }}
              >
                Sao chép
              </Button>
            </div>
            <button
              type="button"
              disabled={props.isUpdating}
              onClick={() => {
                void enable();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 self-start text-sm font-semibold text-gm-ink-muted hover:text-gm-ink disabled:cursor-wait"
            >
              <AppIcon name="refresh" size={16} />
              Tạo link mới (thu hồi link cũ)
            </button>
          </div>
        ) : null}

        <div className="flex items-start gap-3 rounded-2xl border border-gm-success bg-gm-success-soft px-5 py-4">
          <AppIcon name="lock" size={18} className="mt-0.5 shrink-0 text-gm-success" />
          <div>
            <p className="text-sm font-bold text-gm-success">Không lộ dữ liệu riêng tư</p>
            <p className="text-sm text-gm-ink-secondary">
              Trang công khai chỉ hiện tên hiển thị và danh sách món quà. Email, SĐT, số dư xu, lịch
              nhắc và hồ sơ người nhận hoàn toàn bị ẩn.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
};
