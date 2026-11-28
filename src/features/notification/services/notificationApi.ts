/**
 * API Service cho feature Trung tâm thông báo & Cài đặt thông báo (M06).
 * Giao tiếp qua axiosClient tới API Gateway /api/v1/notifications.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  NotificationCategory,
  NotificationItem,
  NotificationListResponse,
  NotificationSettings,
} from '../types';

export const notificationApi = {
  /**
   * Fetches notifications matching optional filter parameters.
   *
   * @param params - Optional user, category, read state, and pagination filters.
   * @returns Normalized notification list with totals and unread count.
   */
  async getNotifications(params?: {
    userId?: number;
    category?: NotificationCategory;
    isRead?: boolean;
    page?: number;
    limit?: number;
  }): Promise<NotificationListResponse> {
    const res = await axiosClient.get<NotificationListResponse | NotificationItem[]>(
      '/v1/notifications',
      {
        params: {
          ...params,
          category: params?.category === 'ALL' ? undefined : params?.category,
        },
      },
    );

    // Chuẩn hóa phản hồi
    if (Array.isArray(res.data)) {
      const items = res.data;
      const unreadCount = items.filter((n) => !n.isRead).length;
      return {
        items,
        total: items.length,
        unreadCount,
      };
    }

    return res.data;
  },

  /**
   * Marks a single notification as read.
   *
   * @param id - Notification identifier.
   * @param userId - Optional user identifier override.
   * @returns Updated notification item.
   */
  async markAsRead(id: number, userId?: number): Promise<NotificationItem> {
    const res = await axiosClient.patch<NotificationItem>(`/v1/notifications/${id}/read`, null, {
      params: { userId: userId ?? 1 },
    });
    return res.data;
  },

  /**
   * Marks all notifications for the user as read.
   *
   * @param userId - Optional user identifier override.
   * @returns Operation status with updated and remaining unread counts.
   */
  async markAllAsRead(
    userId?: number,
  ): Promise<{ success: boolean; updatedCount: number; unreadCount: number }> {
    const res = await axiosClient.patch<{
      success: boolean;
      updatedCount: number;
      unreadCount: number;
    }>('/v1/notifications/read-all', null, { params: { userId: userId ?? 1 } });
    return res.data;
  },

  /**
   * Deletes a non-mandatory notification by identifier.
   *
   * @param id - Notification identifier.
   * @param userId - Optional user identifier override.
   * @returns Deletion confirmation containing the removed ID.
   */
  async deleteNotification(id: number, userId?: number): Promise<{ deleted: boolean; id: number }> {
    const res = await axiosClient.delete<{ deleted: boolean; id: number }>(
      `/v1/notifications/${id}`,
      { params: { userId: userId ?? 1 } },
    );
    return res.data;
  },

  /**
   * Fetches the user's notification preferences.
   *
   * @param userId - Optional user identifier override.
   * @returns Active notification settings.
   */
  async getSettings(userId?: number): Promise<NotificationSettings> {
    const res = await axiosClient.get<NotificationSettings>('/v1/notifications/settings', {
      params: { userId: userId ?? 1 },
    });
    return res.data;
  },

  /**
   * Updates optional notification preferences for the user.
   *
   * @param payload - Partial notification settings to persist.
   * @param userId - Optional user identifier override.
   * @returns Saved notification settings.
   */
  async updateSettings(
    payload: Partial<NotificationSettings>,
    userId?: number,
  ): Promise<NotificationSettings> {
    const res = await axiosClient.put<NotificationSettings>('/v1/notifications/settings', payload, {
      params: { userId: userId ?? 1 },
    });
    return res.data;
  },
};
