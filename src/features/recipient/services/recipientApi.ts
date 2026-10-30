/**
 * API Service cho feature Recipient (Người Nhận Quà).
 *
 * Tất cả HTTP calls liên quan đến người nhận đều đi qua đây.
 * Dùng axiosClient đã được cấu hình sẵn (base URL, timeout, interceptors).
 *
 * TODO: [Team] Cập nhật endpoint URL khi backend sẵn sàng.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  CreateRecipientPayload,
  RecipientApiResponse,
  RecipientListApiResponse,
} from '../types';

/** Tập hợp các hàm gọi API liên quan đến người nhận quà */
export const recipientApi = {
  /**
   * Lấy danh sách tất cả người nhận của user hiện tại.
   *
   * @returns Danh sách người nhận kèm thông tin phân trang.
   */
  async getAll(): Promise<RecipientListApiResponse> {
    // TODO: [Team] Thêm query params phân trang nếu cần (page, limit)
    const response = await axiosClient.get<RecipientListApiResponse>('/recipients');
    return response.data;
  },

  /**
   * Lấy thông tin chi tiết của 1 người nhận theo ID.
   *
   * @param id - ID của người nhận cần lấy.
   * @returns Thông tin chi tiết người nhận.
   */
  async getById(id: string): Promise<RecipientApiResponse> {
    const response = await axiosClient.get<RecipientApiResponse>(`/recipients/${id}`);
    return response.data;
  },

  /**
   * Tạo người nhận mới.
   *
   * @param payload - Dữ liệu form người nhận.
   * @returns Người nhận vừa được tạo từ server.
   */
  async create(payload: CreateRecipientPayload): Promise<RecipientApiResponse> {
    const response = await axiosClient.post<RecipientApiResponse>('/recipients', payload);
    return response.data;
  },

  /**
   * Xóa người nhận theo ID.
   *
   * @param id - ID của người nhận cần xóa.
   */
  async remove(id: string): Promise<void> {
    await axiosClient.delete(`/recipients/${id}`);
  },
};
