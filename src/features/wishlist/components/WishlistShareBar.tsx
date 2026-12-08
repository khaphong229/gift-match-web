'use client';

import { AppIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import type { WishlistShareStatus } from '../types';
import { copyShareLink, formatShortShareUrl } from '../utils/copyShareLink';

/**
 * Thanh trạng thái link công khai phía trên danh sách ước.
 *
 * @param props - Trạng thái chia sẻ và hàm mở modal chia sẻ.
 * @returns Thanh trạng thái link công khai.
 */
export const WishlistShareBar = (props: {
  share: WishlistShareStatus;
  onOpenShare: () => void;
}) => {
  const shareUrl = props.share.isActive ? props.share.shareUrl : null;

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-gm-outline bg-gm-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <AppIcon
          name={shareUrl ? 'globe' : 'lock'}
          size={16}
          className={`shrink-0 ${shareUrl ? 'text-gm-success' : 'text-gm-ink-muted'}`}
        />
        <span className="font-bold text-gm-ink">
          {shareUrl ? 'Đang bật link công khai' : 'Danh sách đang ở chế độ riêng tư'}
        </span>
        <span className="hidden truncate text-xs text-gm-ink-muted md:inline">
          {shareUrl
            ? '· Chỉ hiện tên quà & giá, ẩn toàn bộ dữ liệu cá nhân'
            : '· Bật link công khai để gửi cho bạn bè, người thân'}
        </span>
      </div>

      {shareUrl ? (
        <div className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate rounded-full border border-gm-outline bg-gm-canvas px-3 py-1.5 text-xs font-semibold text-gm-ink-secondary">
            {formatShortShareUrl(shareUrl)}
          </span>
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0"
            onClick={() => {
              void copyShareLink(shareUrl);
            }}
          >
            Sao chép link
          </Button>
        </div>
      ) : (
        <Button variant="secondary" size="sm" className="self-start" onClick={props.onOpenShare}>
          Bật chia sẻ
        </Button>
      )}
    </section>
  );
};
