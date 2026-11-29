'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { FC } from 'react';
import type { NotificationIconType, NotificationItem } from '../types';

export type NotificationCardProps = {
  notification: NotificationItem;
  onMarkAsRead: (id: number) => void;
  onDelete?: (id: number) => void;
};

const formatRelativeTime = (isoString?: string): string => {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  const diffMs = Date.now() - date.getTime();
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

const resolveMascotSrc = (iconType?: NotificationIconType, category?: string): string => {
  if (iconType) {
    switch (iconType) {
      case 'GIGI_REMINDER': {
        return '/assets/gigi-reminder.svg';
      }
      case 'GIGI_COIN': {
        return '/assets/gigi-coin.svg';
      }
      case 'GIGI_HAPPY': {
        return '/assets/gigi-happy.svg';
      }
      case 'GIGI_THINKING': {
        return '/assets/gigi-thinking.svg';
      }
      case 'GIGI_EMPTY': {
        return '/assets/gigi-empty.svg';
      }
      default: {
        break;
      }
    }
  }

  if (category === 'COIN') {
    return '/assets/gigi-coin.svg';
  }
  if (category === 'REMINDER') {
    return '/assets/gigi-reminder.svg';
  }
  return '/assets/gigi-happy.svg';
};

export const NotificationCard: FC<NotificationCardProps> = ({
  notification,
  onMarkAsRead,
  onDelete,
}) => {
  const isUnread = !notification.isRead;
  const iconSrc = resolveMascotSrc(notification.iconType, notification.category);
  const timeText = formatRelativeTime(notification.createdAt);

  const handleCardClick = () => {
    if (isUnread) {
      onMarkAsRead(notification.id);
    }
  };

  return (
    <article
      className={`group relative flex items-center gap-4 rounded-[20px] p-4 transition-all sm:p-5 ${
        isUnread
          ? 'border border-[#ECE6DA] bg-[#FDE8E1] shadow-xs'
          : 'border-2 border-[#ECE6DA] bg-white hover:border-[#ECE6DA]'
      }`}
    >
      <button
        type="button"
        onClick={handleCardClick}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 text-left"
      >
        {/* GiGi Mascot Icon */}
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white/60 p-1 shadow-2xs">
          <Image
            src={iconSrc}
            alt="GiGi notification"
            width={56}
            height={56}
            className="h-full w-full object-contain"
          />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-sans text-[15px] leading-snug font-bold text-[#23272D]">
              {notification.title}
            </h3>
            {notification.isMandatory && (
              <span
                title="Thông báo quan trọng từ hệ thống"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FDF3D8] px-2 py-0.5 text-[10px] font-bold text-[#7A5300]"
              >
                🔒 Bắt buộc
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed font-semibold text-[#7D828A]">
            {notification.body}
          </p>
          <span className="mt-1 block text-xs font-bold text-[#7D828A]">{timeText}</span>
        </div>
      </button>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center gap-2.5">
        {notification.actionUrl && (
          <Link
            href={notification.actionUrl}
            onClick={(e) => {
              e.stopPropagation();
              if (isUnread) {
                onMarkAsRead(notification.id);
              }
            }}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-4 text-sm font-bold whitespace-nowrap text-[#23272D] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all hover:bg-[#FCF9F2] hover:text-[#EF6B5B] active:scale-98"
          >
            {notification.actionLabel ?? 'Xem ngay'}
          </Link>
        )}

        {/* Unread dot */}
        {isUnread && (
          <span
            aria-label="Chưa đọc"
            title="Chưa đọc"
            className="h-3 w-3 shrink-0 rounded-full border border-[#ECE6DA] bg-[#FDE8E1]"
          />
        )}

        {/* Delete button (only for non-mandatory) */}
        {!notification.isMandatory && onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            aria-label="Xóa thông báo"
            title="Xóa thông báo"
            className="hidden h-8 w-8 items-center justify-center rounded-full text-[#7D828A] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white hover:text-[#C83E3B] sm:inline-flex"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        )}
      </div>
    </article>
  );
};
