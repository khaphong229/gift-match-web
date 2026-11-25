'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, type FC } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  closeSettingsModal,
  deleteNotificationThunk,
  fetchNotifications,
  fetchNotificationSettings,
  markAllAsReadThunk,
  markAsReadThunk,
  openSettingsModal,
  setCategoryFilter,
  updateNotificationSettingsThunk,
} from '../slices/notificationSlice';
import { subscribeToPushNotifications } from '../services/pushNotification';
import type { NotificationCategory, NotificationSettings } from '../types';
import { NotificationCard } from './NotificationCard';
import { NotificationSettingsModal } from './NotificationSettingsModal';

const CATEGORY_TABS: Array<{ id: NotificationCategory; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'REMINDER', label: 'Nhắc quà' },
  { id: 'COIN', label: 'Coin' },
  { id: 'SYSTEM', label: 'Hệ thống' },
];

export const NotificationCenterClient: FC = () => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const currentUserId = user?.id ? Number(user.id) : 5;
  const currentUserEmail = user?.email || 'tranghz2003@gmail.com';

  const {
    items,
    unreadCount,
    categoryCounts,
    selectedCategory,
    status,
    settings,
    isSettingsModalOpen,
  } = useAppSelector((state) => state.notification);

  const isLoading = status === 'loading';

  // Automatically re-bind push subscription for multi-account login if already granted
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      void subscribeToPushNotifications(currentUserId, currentUserEmail);
    }
  }, [currentUserId, currentUserEmail]);

  useEffect(() => {
    void dispatch(
      fetchNotifications({
        userId: currentUserId,
        category: selectedCategory === 'ALL' ? undefined : selectedCategory,
      }),
    );
    void dispatch(fetchNotificationSettings());
  }, [dispatch, selectedCategory, currentUserId]);

  const handleTabChange = useCallback(
    (category: NotificationCategory) => {
      dispatch(setCategoryFilter(category));
    },
    [dispatch],
  );

  const handleMarkAsRead = useCallback(
    (id: number) => {
      void dispatch(markAsReadThunk({ id, userId: currentUserId }));
    },
    [dispatch, currentUserId],
  );

  const handleMarkAllAsRead = useCallback(() => {
    void dispatch(markAllAsReadThunk(currentUserId));
  }, [dispatch, currentUserId]);

  const handleDelete = useCallback(
    (id: number) => {
      void dispatch(deleteNotificationThunk({ id, userId: currentUserId }));
    },
    [dispatch, currentUserId],
  );

  const handleOpenSettings = useCallback(() => {
    dispatch(openSettingsModal());
  }, [dispatch]);

  const handleCloseSettings = useCallback(() => {
    dispatch(closeSettingsModal());
  }, [dispatch]);

  const handleSaveSettings = useCallback(
    async (draft: Partial<NotificationSettings>) => {
      await dispatch(updateNotificationSettingsThunk(draft)).unwrap();
    },
    [dispatch],
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-8 sm:px-8 lg:px-12">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1C1F26] sm:text-4xl">
            Thông báo
          </h1>
          <p className="mt-1 text-sm font-semibold text-[#5B6170]">
            Theo dõi nhắc hẹn sự kiện, biến động ví xu và thông báo từ GiGi
          </p>
        </div>

        {/* Filter Pills & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const isActive = selectedCategory === tab.id;
            const count = categoryCounts?.[tab.id] ?? 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-all ${
                  isActive
                    ? 'border border-[#DAD6CE] bg-[#1C1F26] text-[#F7F5F0] shadow-[0_0_0_3px_#8FD3C7]'
                    : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-black ${
                    isActive
                      ? 'bg-[#8FD3C7] text-[#0B6B5D]'
                      : 'bg-[#EAE6DD] text-[#5B6170]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {/* Mark All As Read */}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-transparent px-3 text-sm font-bold text-[#0B6B5D] transition-colors hover:bg-[#E2F1EE]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Đánh dấu đã đọc</span>
            </button>
          )}

          {/* Settings Button */}
          <button
            type="button"
            onClick={handleOpenSettings}
            title="Cài đặt thông báo"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#DAD6CE] bg-white px-3.5 text-sm font-bold text-[#1C1F26] shadow-2xs transition-colors hover:bg-[#F7F5F0]"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span className="hidden sm:inline">Cài đặt</span>
          </button>
        </div>
      </div>

      {/* 2. Main Grid: Notification List + Right Status Panel */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        {/* Left Column: List of Notifications */}
        <div className="flex flex-col gap-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[24px] border border-[#DAD6CE] bg-white p-12 text-center shadow-2xs">
              <div className="relative mb-3 h-20 w-20">
                <Image
                  src="/assets/gigi-empty.svg"
                  alt="Không có thông báo"
                  fill
                  className="object-contain"
                />
              </div>
              <h3 className="text-lg font-bold text-[#1C1F26]">
                Không có thông báo nào trong mục này
              </h3>
              <p className="mt-1 max-w-sm text-sm font-semibold text-[#5B6170]">
                {selectedCategory === 'ALL'
                  ? 'Khi có sự kiện nhắc hẹn hoặc cập nhật mới từ hệ thống, GiGi sẽ gửi tại đây.'
                  : 'Hãy chọn danh mục "Tất cả" hoặc quay lại sau.'}
              </p>
              <Link
                href="/lich"
                className="mt-5 inline-flex h-9 items-center justify-center rounded-full bg-[#0E7C6B] px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0A5F52]"
              >
                Xem lịch sự kiện
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <NotificationCard
                key={item.id}
                notification={item}
                onMarkAsRead={handleMarkAsRead}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>

        {/* Right Column: GiGi Companion Status Card (Matches V1-Notifications.html) */}
        <aside className="sticky top-24 flex flex-col gap-4">
          <div className="text-xs font-black tracking-widest text-[#5B6170] uppercase">
            TRẠNG THÁI & HỖ TRỢ
          </div>

          <div className="flex flex-col items-center rounded-[24px] border border-[#DAD6CE] bg-white p-7 text-center shadow-2xs">
            <div className="relative mb-3 h-22 w-22">
              <Image
                src={unreadCount === 0 ? '/assets/gigi-happy.svg' : '/assets/gigi-reminder.svg'}
                alt="GiGi"
                width={88}
                height={88}
                className="object-contain"
              />
            </div>
            <h2 className="font-sans text-xl font-bold tracking-tight text-[#1C1F26]">
              {unreadCount === 0 ? 'Hết thông báo mới rồi!' : 'GiGi luôn đồng hành'}
            </h2>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-[#5B6170]">
              {unreadCount === 0
                ? 'Bạn đã đọc hết mọi thông báo! GiGi báo bạn hoàn toàn yên tâm, không bỏ lỡ ngày quan trọng nào.'
                : 'GiGi tự động phân tích người nhận và gửi nhắc nhở kèm 3–5 món quà hợp gu trước 7, 3, 1 ngày.'}
            </p>

            <div className="mt-5 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={handleOpenSettings}
                className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[#DAD6CE] bg-[#F7F5F0] text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#EFECE6]"
              >
                Cấu hình bật/tắt nhắc nhở
              </button>
              <Link
                href="/lich"
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#0E7C6B] text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0A5F52]"
              >
                Mở Lịch nhắc quà
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* 3. Notification Settings Modal */}
      <NotificationSettingsModal
        isOpen={isSettingsModalOpen}
        settings={settings}
        isLoading={isLoading}
        onClose={handleCloseSettings}
        onSave={handleSaveSettings}
      />
    </div>
  );
};
