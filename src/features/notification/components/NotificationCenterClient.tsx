'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { subscribeToPushNotifications } from '../services/pushNotification';
import {
  deleteNotificationThunk,
  fetchNotifications,
  fetchNotificationSettings,
  markAllAsReadThunk,
  markAsReadThunk,
  openSettingsModal,
  setCategoryFilter,
} from '../slices/notificationSlice';
import type { NotificationCategory, NotificationItem } from '../types';
import { NotificationCard } from './NotificationCard';
import { NotificationDetailModal } from './NotificationDetailModal';

const CATEGORY_TABS: { id: NotificationCategory; label: string }[] = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'REMINDER', label: 'Nhắc quà' },
  { id: 'COIN', label: 'Coin' },
  { id: 'SYSTEM', label: 'Hệ thống' },
];

export const NotificationCenterClient: FC = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user } = useAuth();
  const currentUserId = user?.id ? Number(user.id) : 5;
  const userEmail = user?.email;
  const currentUserEmail =
    userEmail === undefined || userEmail === '' ? 'tranghz2003@gmail.com' : userEmail;
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const handledPushNotificationId = useRef<string | null>(null);

  const { items, unreadCount, categoryCounts, selectedCategory, settings } = useAppSelector(
    (state) => state.notification,
  );

  // Automatically re-bind push subscription for multi-account login if already granted
  useEffect(() => {
    if (
      settings.channelWebPush &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      void subscribeToPushNotifications(currentUserId, currentUserEmail);
    }
  }, [currentUserId, currentUserEmail, settings.channelWebPush]);

  useEffect(() => {
    void dispatch(fetchNotificationSettings());
  }, [dispatch]);

  // Tải lại danh sách mỗi khi cấu hình thông báo thay đổi (tắt In-App → ẩn hết, tắt gợi ý quà → bỏ gợi ý)
  useEffect(() => {
    void dispatch(
      fetchNotifications({
        userId: currentUserId,
        category: selectedCategory === 'ALL' ? undefined : selectedCategory,
      }),
    );
  }, [dispatch, selectedCategory, currentUserId, settings]);

  useEffect(() => {
    const notificationId = new URLSearchParams(window.location.search).get('notificationId');
    if (!notificationId || handledPushNotificationId.current === notificationId) {
      return;
    }

    const notification = items.find((item) => String(item.id) === notificationId);
    if (!notification) {
      return;
    }

    handledPushNotificationId.current = notificationId;
    if (!notification.isRead) {
      void dispatch(markAsReadThunk({ id: notification.id, userId: currentUserId }));
    }
    // oxlint-disable-next-line react/react-compiler
    setSelectedNotification(notification);
    router.replace('/thong-bao', { scroll: false });
  }, [currentUserId, dispatch, items, router]);

  const handleTabChange = useCallback(
    (category: NotificationCategory) => {
      dispatch(setCategoryFilter(category));
    },
    [dispatch],
  );

  const handleMarkAllAsRead = useCallback(() => {
    void dispatch(markAllAsReadThunk(currentUserId));
  }, [dispatch, currentUserId]);

  const handleMarkAsRead = useCallback(
    (id: number) => {
      void dispatch(markAsReadThunk({ id, userId: currentUserId }));
    },
    [currentUserId, dispatch],
  );

  const handleDelete = useCallback(
    (id: number) => {
      void dispatch(deleteNotificationThunk({ id, userId: currentUserId }));
    },
    [dispatch, currentUserId],
  );

  const handleOpenDetails = useCallback(
    (notification: NotificationItem) => {
      if (!notification.isRead) {
        void dispatch(markAsReadThunk({ id: notification.id, userId: currentUserId }));
      }
      setSelectedNotification(notification);
    },
    [currentUserId, dispatch],
  );

  const handleOpenSettings = useCallback(() => {
    void dispatch(fetchNotificationSettings());
    dispatch(openSettingsModal());
  }, [dispatch]);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-8 sm:px-8 lg:px-12">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl">
              Thông báo
            </h1>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                title="Đánh dấu tất cả thông báo là đã đọc"
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#D95D4C] shadow-2xs transition-colors hover:bg-[#FDE8E1]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Đọc tất cả</span>
              </button>
            )}
          </div>
          <p className="mt-1 text-sm font-semibold text-[#7D828A]">
            Theo dõi nhắc hẹn sự kiện, biến động ví xu và thông báo từ GiGi
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const isActive = selectedCategory === tab.id;
            const count = categoryCounts?.[tab.id] ?? 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  handleTabChange(tab.id);
                }}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-all ${
                  isActive
                    ? 'border border-[#ECE6DA] bg-[#23272D] text-[#FCF9F2] shadow-[0_0_0_3px_#FDE8E1]'
                    : 'border border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#FCF9F2]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-black ${
                    isActive ? 'bg-[#FDE8E1] text-[#D95D4C]' : 'bg-[#F3EFE6] text-[#7D828A]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Main Grid: Notification List + Right Status Panel */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        {/* Left Column: List of Notifications */}
        <div className="flex flex-col gap-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[24px] border border-[#ECE6DA] bg-white p-12 text-center shadow-2xs">
              <div className="relative mb-3 h-20 w-20">
                <Image
                  src="/assets/gigi-empty.svg"
                  alt="Không có thông báo"
                  fill
                  className="object-contain"
                />
              </div>
              <h3 className="text-lg font-bold text-[#23272D]">
                Không có thông báo nào trong mục này
              </h3>
              <p className="mt-1 max-w-sm text-sm font-semibold text-[#7D828A]">
                {selectedCategory === 'ALL'
                  ? 'Khi có sự kiện nhắc hẹn hoặc cập nhật mới từ hệ thống, GiGi sẽ gửi tại đây.'
                  : 'Hãy chọn danh mục "Tất cả" hoặc quay lại sau.'}
              </p>
              <Link
                href="/lich"
                className="mt-5 inline-flex h-9 items-center justify-center rounded-full bg-[#EF6B5B] px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D95D4C]"
              >
                Xem lịch sự kiện
              </Link>
            </div>
          ) : (
            items.map((item, idx) => (
              <NotificationCard
                key={`notif-${item.id}-${idx}`}
                notification={item}
                onMarkAsRead={handleMarkAsRead}
                onOpenDetails={handleOpenDetails}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>

        {/* Right Column: GiGi Companion Status Card (Matches V1-Notifications.html) */}
        <aside className="sticky top-24 flex flex-col gap-4">
          <div className="text-xs font-black tracking-widest text-[#7D828A] uppercase">
            TRẠNG THÁI & HỖ TRỢ
          </div>

          <div className="flex flex-col items-center rounded-[24px] border border-[#ECE6DA] bg-white p-7 text-center shadow-2xs">
            <div className="relative mb-3 h-22 w-22">
              <Image
                src={unreadCount === 0 ? '/assets/gigi-happy.svg' : '/assets/gigi-reminder.svg'}
                alt="GiGi"
                width={88}
                height={88}
                className="object-contain"
              />
            </div>
            <h2 className="font-sans text-xl font-bold tracking-tight text-[#23272D]">
              {unreadCount === 0 ? 'Hết thông báo mới rồi!' : 'GiGi luôn đồng hành'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed font-semibold text-[#7D828A]">
              {unreadCount === 0
                ? 'Bạn đã đọc hết mọi thông báo! GiGi báo bạn hoàn toàn yên tâm, không bỏ lỡ ngày quan trọng nào.'
                : 'GiGi tự động phân tích người nhận và gửi nhắc nhở kèm 3–5 món quà hợp gu trước 7, 3, 1 ngày.'}
            </p>

            <div className="mt-5 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={handleOpenSettings}
                className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[#ECE6DA] bg-[#FCF9F2] text-sm font-bold text-[#23272D] transition-colors hover:bg-[#F3EFE6]"
              >
                Cấu hình bật/tắt nhắc nhở
              </button>
              <Link
                href="/lich"
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#EF6B5B] text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
              >
                Mở Lịch nhắc quà
              </Link>
            </div>
          </div>
        </aside>
      </div>
      <NotificationDetailModal
        notification={selectedNotification}
        onClose={() => {
          setSelectedNotification(null);
        }}
      />
    </div>
  );
};
