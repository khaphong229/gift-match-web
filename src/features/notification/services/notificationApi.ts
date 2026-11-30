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
   * Lấy danh sách thông báo theo bộ lọc
   * @param params - Bộ lọc (userId, category, isRead, page, limit)
   * @returns Danh sách thông báo đã chuẩn hóa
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
   * Đánh dấu 1 thông báo là đã đọc
   * @param id - ID thông báo
   * @param userId - ID người dùng
   * @returns Thông báo sau khi cập nhật
   */
  async markAsRead(id: number, userId?: number): Promise<NotificationItem> {
    const res = await axiosClient.patch<NotificationItem>(
      `/v1/notifications/${id}/read`,
      {},
      {
        params: { userId: userId ?? 5 },
      },
    );
    return res.data;
  },

  /**
   * Đánh dấu tất cả thông báo là đã đọc
   * @param userId - ID người dùng
   * @returns Kết quả cập nhật và số thông báo chưa đọc còn lại
   */
  async markAllAsRead(
    userId?: number,
  ): Promise<{ success: boolean; updatedCount: number; unreadCount: number }> {
    const res = await axiosClient.patch<{
      success: boolean;
      updatedCount: number;
      unreadCount: number;
    }>('/v1/notifications/read-all', {}, { params: { userId: userId ?? 5 } });
    return res.data;
  },

  /**
   * Xóa 1 thông báo (chỉ thông báo không bắt buộc)
   * @param id - ID thông báo
   * @param userId - ID người dùng
   * @returns Kết quả xóa
   */
  async deleteNotification(id: number, userId?: number): Promise<{ deleted: boolean; id: number }> {
    const res = await axiosClient.delete<{ deleted: boolean; id: number }>(
      `/v1/notifications/${id}`,
      { params: { userId: userId ?? 5 } },
    );
    return res.data;
  },

  /**
   * Lấy cấu hình bật/tắt nhận thông báo của người dùng
   * @param userId - ID người dùng
   * @returns Cấu hình thông báo
   */
  async getSettings(userId?: number): Promise<NotificationSettings> {
    const res = await axiosClient.get<NotificationSettings>('/v1/notifications/settings', {
      params: { userId: userId ?? 5 },
    });
    return res.data;
  },

  /**
   * Cập nhật cấu hình thông báo tùy chọn
   * @param payload - Các trường cấu hình cần cập nhật
   * @param userId - ID người dùng
   * @returns Cấu hình thông báo sau khi cập nhật
   */
  async updateSettings(
    payload: Partial<NotificationSettings>,
    userId?: number,
  ): Promise<NotificationSettings> {
    const res = await axiosClient.put<NotificationSettings>('/v1/notifications/settings', payload, {
      params: { userId: userId ?? 5 },
    });
    return res.data;
  },
};
