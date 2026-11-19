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

/**
 * Lấy User ID đã lưu trong localStorage hoặc mặc định là 1.
 */
export const getStoredUserId = (): number => {
  if (typeof window === 'undefined') {
    return 1;
  }
  try {
    const raw = localStorage.getItem('auth_user') ?? localStorage.getItem('user');
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null && 'id' in parsed) {
        const idVal = parsed.id;
        if (typeof idVal === 'number' || typeof idVal === 'string') {
          return Number(idVal) || 1;
        }
      }
    }
  } catch {
    // Ignore JSON error
  }
  return 1;
};

/** Tập hợp các hàm gọi API liên quan đến người nhận quà */
export const recipientApi = {
  /**
   * Lấy danh sách tất cả người nhận của user hiện tại.
   *
   * @returns Danh sách người nhận kèm thông tin phân trang.
   */
  async getAll(): Promise<RecipientListApiResponse> {
    const userId = getStoredUserId();
    const response = await axiosClient.get<RecipientListApiResponse>(`/recipients?userId=${userId}`);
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
    const userId = getStoredUserId();
    const body = {
      userId,
      name: payload.name,
      relationship: payload.relationship.toUpperCase(),
      birthday: payload.birthday,
      notes: payload.notes,
    };
    const response = await axiosClient.post<RecipientApiResponse>('/recipients', body);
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
