'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, Card, Chip, EmptyState } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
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
  { id: 'REMINDER', label: 'Nhắc dịp' },
  { id: 'COIN', label: 'Xu & Quà' },
  { id: 'SYSTEM', label: 'Hệ thống' },
];

/**
 * Màn hình Trung tâm thông báo (/thong-bao) với bộ lọc danh mục và danh sách thông báo một cột gọn gàng.
 *
 * @returns Giao diện Trung tâm thông báo khớp Figma.
 */
export const NotificationCenterClient = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const currentUserId = user?.id ? Number(user.id) : 5;
  const currentUserEmail = user?.email;
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const handledPushNotificationId = useRef<string | null>(null);

  const { items, unreadCount, categoryCounts, selectedCategory, settings } = useAppSelector(
    (state) => state.notification,
  );

  // Tự đồng bộ lại push subscription khi đổi tài khoản nếu trình duyệt đã cấp quyền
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

  // Tải lại danh sách mỗi khi bộ lọc hoặc cấu hình thông báo thay đổi
  useEffect(() => {
    void dispatch(
      fetchNotifications({
        userId: currentUserId,
        category: selectedCategory === 'ALL' ? undefined : selectedCategory,
      }),
    );
  }, [dispatch, selectedCategory, currentUserId, settings]);

  // Mở chi tiết thông báo khi người dùng bấm trực tiếp từ Web Push (?notificationId=...)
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

  const handleTabChange = (category: NotificationCategory) => {
    dispatch(setCategoryFilter(category));
  };

  const handleMarkAsRead = (id: number) => {
    void dispatch(markAsReadThunk({ id, userId: currentUserId }));
  };

  const handleMarkAllAsRead = () => {
    void dispatch(markAllAsReadThunk(currentUserId));
  };

  const handleDelete = (id: number) => {
    void dispatch(deleteNotificationThunk({ id, userId: currentUserId }));
  };

  const handleOpenSettings = () => {
    void dispatch(fetchNotificationSettings());
    dispatch(openSettingsModal());
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <UserPageHeader
        title="Trung tâm thông báo"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<AppIcon name="settings" size={15} />}
              onClick={handleOpenSettings}
            >
              Cài đặt
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={unreadCount === 0}
              onClick={handleMarkAllAsRead}
            >
              Đánh dấu đã đọc tất cả
            </Button>
          </>
        }
      />

      <nav aria-label="Lọc loại thông báo" className="flex flex-wrap items-center gap-2">
        {CATEGORY_TABS.map((tab) => {
          const isActive = selectedCategory === tab.id;
          const count = categoryCounts?.[tab.id] ?? 0;
          const label = count > 0 ? `${tab.label} (${count})` : tab.label;

          return (
            <Chip
              key={tab.id}
              tone="filter"
              selectedTone="primary"
              isSelected={isActive}
              onClick={() => {
                handleTabChange(tab.id);
              }}
            >
              {label}
            </Chip>
          );
        })}
      </nav>

      <Card radius="lg" padding="md" className="flex flex-col gap-3">
        {items.length === 0 ? (
          <EmptyState
            title="Không có thông báo nào trong mục này"
            description={
              selectedCategory === 'ALL'
                ? 'Khi có sự kiện nhắc hẹn hoặc cập nhật mới từ hệ thống, GiGi sẽ gửi tại đây.'
                : 'Hãy chọn danh mục "Tất cả" hoặc quay lại sau.'
            }
            actionLabel="Xem lịch nhắc dịp"
            onActionClick={() => {
              router.push('/lich');
            }}
            className="border-0 shadow-none"
          />
        ) : (
          items.map((item) => (
            <NotificationCard
              key={item.id}
              notification={item}
              onMarkAsRead={handleMarkAsRead}
              onOpenDetails={setSelectedNotification}
              onDelete={handleDelete}
            />
          ))
        )}
      </Card>

      <NotificationDetailModal
        notification={selectedNotification}
        onClose={() => {
          setSelectedNotification(null);
        }}
      />
    </div>
  );
};
