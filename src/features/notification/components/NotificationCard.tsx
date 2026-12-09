'use client';

import type { FeatureIconName } from '@/components/icons';
import { FeatureIcon } from '@/components/icons';
import { Badge, Button, IconButton } from '@/components/ui';
import { useNow } from '@/features/calendar/hooks/useNow';
import type { NotificationItem } from '../types';

type NotificationCardProps = {
  notification: NotificationItem;
  onMarkAsRead: (id: number) => void;
  onOpenDetails?: (notification: NotificationItem) => void;
  onDelete?: (id: number) => void;
};

const formatRelativeTime = (isoString: string | undefined, nowMs: number): string => {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  const diffMs = nowMs - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) {
    return 'Vừa xong';
  }
  if (diffMin < 60) {
    return `${diffMin} phút trước`;
  }
  if (diffHour < 24) {
    return `${diffHour} giờ trước`;
  }
  if (diffDay === 1) {
    return 'Hôm qua';
  }
  if (diffDay < 7) {
    return `${diffDay} ngày trước`;
  }

  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const resolveCategoryBadge = (
  category: NotificationItem['category'],
  isUnread: boolean,
): { icon: FeatureIconName; boxClass: string } => {
  if (category === 'REMINDER') {
    return {
      icon: 'reminder',
      boxClass: isUnread ? 'border-gm-outline/80 bg-white' : 'border-[#F2DEC0] bg-[#FFF8E8]',
    };
  }
  if (category === 'COIN') {
    return {
      icon: 'coin',
      boxClass: isUnread ? 'border-gm-outline/80 bg-white' : 'border-[#F2DEC0] bg-[#FFF8E8]',
    };
  }
  return {
    icon: 'ai-sparkle',
    boxClass: isUnread ? 'border-gm-outline/80 bg-white' : 'border-[#F5D0C8] bg-[#FFF0EC]',
  };
};

/**
 * Thẻ hiển thị một dòng thông báo trong Trung tâm thông báo.
 *
 * @param props - Dữ liệu thông báo cùng các thao tác đánh dấu đã đọc và xóa.
 * @returns Dòng thông báo phân biệt rõ trạng thái chưa đọc và đã đọc.
 */
export const NotificationCard = (props: NotificationCardProps) => {
  const { notification } = props;
  const isUnread = !notification.isRead;
  const badge = resolveCategoryBadge(notification.category, isUnread);
  // Tự cập nhật "x phút trước" mà không cần reload
  const now = useNow(60_000);
  const timeText = formatRelativeTime(notification.createdAt, now.getTime());
  const actionLabel = notification.actionLabel === '' ? null : notification.actionLabel;

  const handleCardClick = () => {
    if (isUnread) {
      props.onMarkAsRead(notification.id);
    }
    props.onOpenDetails?.(notification);
  };

  const rowClass = isUnread
    ? 'rounded-2xl border border-gm-primary bg-gm-primary-soft px-4 py-3.5'
    : 'rounded-2xl border border-gm-outline bg-gm-canvas px-4 py-3.5';

  const timestampClass = isUnread
    ? 'text-xs font-semibold text-gm-primary-ink'
    : 'text-xs font-semibold text-gm-ink-muted';

  return (
    <article
      className={`group flex flex-col gap-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${rowClass}`}
    >
      <button
        type="button"
        onClick={handleCardClick}
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5 rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-gm-primary/40"
      >
        <span
          aria-hidden="true"
          className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${badge.boxClass}`}
        >
          <FeatureIcon name={badge.icon} size={26} />
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate font-sans text-[15px] leading-snug font-bold text-gm-ink">
              {notification.title}
            </span>
            {notification.isMandatory && <Badge variant="warning">Bắt buộc</Badge>}
          </span>
          <span className="line-clamp-2 text-sm leading-relaxed font-medium text-gm-ink-secondary">
            {notification.body}
          </span>
          <span className={timestampClass}>{timeText}</span>
        </span>
      </button>

      <div className="flex shrink-0 items-center justify-end gap-2 sm:justify-start">
        {notification.actionUrl && (
          <Button href={notification.actionUrl} variant="secondary" size="sm">
            {actionLabel ?? 'Xem ngay'}
          </Button>
        )}

        {isUnread && (
          <span
            aria-label="Chưa đọc"
            title="Chưa đọc"
            className="h-2.5 w-2.5 shrink-0 rounded-full bg-gm-primary"
          />
        )}

        {!notification.isMandatory && props.onDelete && (
          <IconButton
            icon="trash"
            size="sm"
            label="Xóa thông báo"
            onClick={() => {
              props.onDelete?.(notification.id);
            }}
          />
        )}
      </div>
    </article>
  );
};
