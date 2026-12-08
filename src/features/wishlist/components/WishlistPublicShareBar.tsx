'use client';

import { AppIcon } from '@/components/icons';
import { Button, toast } from '@/components/ui';
import type { WishlistShareStatus } from '../types';

/**
 * Thanh trạng thái 1 dòng gọn gàng (`PublicShareBar`, Figma `148:3762`),
 * chỉ hiển thị khi người dùng đang bật chia sẻ công khai danh sách ước.
 *
 * @param props - Trạng thái chia sẻ công khai hiện tại từ `SVC-1`.
 * @returns Thanh trạng thái kèm đường dẫn rút gọn và nút sao chép nhanh, hoặc `null`.
 */
export const WishlistPublicShareBar = (props: { share: WishlistShareStatus }) => {
  if (!props.share.isActive || !props.share.shareUrl) {
    return null;
  }

  const { shareUrl } = props.share;
  const displayUrl = shareUrl.replace(/^https?:\/\//iu, '');

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Đã sao chép link chia sẻ');
    } catch {
      toast.error('Không sao chép được', {
        message: 'Hãy mở hộp thoại chia sẻ để sao chép thủ công.',
      });
    }
  };

  return (
    <section
      aria-label="Trạng thái chia sẻ công khai"
      className="flex flex-col justify-between gap-3 rounded-2xl border border-gm-outline bg-white px-4 py-3 shadow-gm-card-sm sm:flex-row sm:items-center sm:px-5"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5">
        <AppIcon name="globe" size={18} className="shrink-0 text-gm-success" />
        <span className="font-semibold text-gm-ink">Đang bật link công khai</span>
        {props.share.publicTitle ? (
          <span className="truncate text-gm-ink-secondary">{`· “${props.share.publicTitle}”`}</span>
        ) : null}
        <span className="text-gm-ink-muted tabular-nums">
          {`· Đã có ${props.share.viewCount} lượt xem`}
        </span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <span
          title={shareUrl}
          className="max-w-[240px] truncate rounded-full border border-gm-outline bg-gm-canvas px-3 py-1.5 text-xs font-semibold text-gm-ink-secondary"
        >
          {displayUrl}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            void handleCopyLink();
          }}
        >
          Sao chép link
        </Button>
      </div>
    </section>
  );
};
