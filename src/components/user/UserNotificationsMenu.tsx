'use client';

/**
 * UserNotificationsMenu — Nút chuông trên header kèm menu thả xuống liệt kê thông báo gần đây.
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';
import { Badge, IconButton } from '@/components/ui';
import type { NotificationItem } from '@/features/notification/types';
import { useCloseOnOutsidePointer } from './useCloseOnOutsidePointer';

const CATEGORY_BADGES: Record<
  NotificationItem['category'],
  { label: string; variant: 'primary' | 'warning' | 'neutral' }
> = {
  REMINDER: { label: 'Nhắc quà', variant: 'primary' },
  COIN: { label: 'Gift Coin', variant: 'warning' },
  SYSTEM: { label: 'Hệ thống', variant: 'neutral' },
};

/**
 * Đổi thời điểm tạo thông báo thành khoảng thời gian tương đối, vd `5 phút trước`.
 *
 * @param createdAt - Thời điểm tạo (ISO 8601).
 * @returns Chuỗi thời gian tương đối.
 */
const formatNotificationTime = (createdAt?: string) => {
  if (!createdAt) {
    return '';
  }
  const diffMs = Date.now() - new Date(createdAt).getTime();
  if (Number.isNaN(diffMs)) {
    return createdAt;
  }
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) {
    return 'Vừa xong';
  }
  if (diffMin < 60) {
    return `${diffMin} phút trước`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} giờ trước`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} ngày trước`;
  }
  return new Date(createdAt).toLocaleDateString('vi-VN');
};

const NotificationRow = (props: { item: NotificationItem; onClick: () => void }) => {
  const badge = CATEGORY_BADGES[props.item.category];

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`flex w-full cursor-pointer items-start gap-2.5 rounded-gm-tile p-3 text-left transition-colors ${
        props.item.isRead ? 'hover:bg-gm-canvas' : 'bg-gm-primary-soft/50 hover:bg-gm-primary-soft'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Badge variant={badge.variant}>{badge.label}</Badge>
          <p className="truncate text-sm font-medium text-gm-ink">{props.item.title}</p>
        </div>
        <p className="mt-1 line-clamp-2 text-xs text-gm-ink-secondary">{props.item.body}</p>
        <span className="mt-1.5 block text-xs text-gm-ink-muted">
          {formatNotificationTime(props.item.createdAt)}
        </span>
      </div>
      {!props.item.isRead && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gm-primary" />}
    </button>
  );
};

/**
 * Nút chuông và menu thông báo trên header.
 *
 * @param props - Danh sách thông báo, số chưa đọc, trạng thái mở và các hành động.
 * @returns Nút chuông kèm menu thả xuống.
 */
export const UserNotificationsMenu = (props: {
  items: NotificationItem[];
  unreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onItemClick: (item: NotificationItem) => void;
  onReadAll: () => void;
  onOpenSettings: () => void;
}) => {
  const containerRef = useCloseOnOutsidePointer({ isOpen: props.isOpen, onClose: props.onClose });

  return (
    <div ref={containerRef} className="relative">
      <IconButton
        icon="bell"
        label="Trung tâm thông báo"
        onClick={props.onToggle}
        className="size-9! rounded-full!"
      />
      {props.unreadCount > 0 && (
        <span className="pointer-events-none absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gm-primary px-1 text-xs leading-none font-semibold text-white tabular-nums ring-2 ring-gm-surface">
          {props.unreadCount > 9 ? '9+' : props.unreadCount}
        </span>
      )}

      {props.isOpen && (
        <div className="fixed inset-x-4 top-[72px] z-50 w-auto rounded-gm-card border border-gm-outline bg-gm-surface p-4 shadow-gm-modal sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-3 sm:w-96">
          <div className="flex items-center justify-between border-b border-gm-outline pb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gm-ink">Trung tâm thông báo</span>
              {props.unreadCount > 0 && (
                <Badge variant="primary">{`${props.unreadCount} mới`}</Badge>
              )}
            </div>
            {props.unreadCount > 0 && (
              <button
                type="button"
                onClick={props.onReadAll}
                className="cursor-pointer text-xs font-medium text-gm-primary-ink hover:underline"
              >
                Đã đọc tất cả
              </button>
            )}
          </div>

          <div className="mt-3 flex max-h-80 flex-col gap-1 overflow-y-auto pr-1">
            {props.items.length === 0 ? (
              <p className="py-8 text-center text-sm text-gm-ink-muted">Chưa có thông báo nào</p>
            ) : (
              props.items.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  onClick={() => {
                    props.onItemClick(item);
                  }}
                />
              ))
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-gm-outline pt-2">
            <button
              type="button"
              onClick={() => {
                props.onClose();
                props.onOpenSettings();
              }}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 py-1.5 text-xs font-medium text-gm-ink-muted transition-colors hover:text-gm-primary-ink"
            >
              <AppIcon name="settings" size={14} />
              Cài đặt thông báo
            </button>
            <Link
              href="/thong-bao"
              onClick={props.onClose}
              className="inline-flex min-h-9 items-center gap-1 py-1.5 text-xs font-semibold text-gm-primary-ink hover:underline"
            >
              Xem tất cả
              <AppIcon name="chevron-right" size={14} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
