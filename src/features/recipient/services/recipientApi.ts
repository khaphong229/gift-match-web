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
  Recipient,
  RecipientGender,
  RecipientRelationship,
} from '../types';

/**
 * Lấy User ID đã lưu trong localStorage hoặc mặc định là 1.
 *
 * @returns User ID đã lưu, hoặc 1 nếu không có.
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

type BackendRecipient = {
  id: number;
  name: string;
  relationship: string;
  gender?: string;
  birthday?: string | null;
  notes?: string | null;
  createdAt: string;
};

const normalizeRelationship = (relationship: string): RecipientRelationship => {
  const value = relationship.trim().toLocaleLowerCase();
  const relationships: Record<string, RecipientRelationship> = {
    friend: 'friend',
    colleague: 'colleague',
    teacher: 'teacher',
    family: 'family',
    mother: 'family',
    father: 'family',
    sibling: 'family',
    brother: 'family',
    sister: 'family',
    relative: 'family',
  };
  return relationships[value] ?? 'other';
};

const normalizeGender = (gender?: string): RecipientGender | undefined => {
  const value = gender?.trim().toLocaleLowerCase();
  if (value === 'female' || value === 'male') {
    return value;
  }
  return value ? 'other' : undefined;
};

const toRecipient = (record: BackendRecipient): Recipient => {
  const relationship = normalizeRelationship(record.relationship);
  const rawRelationship = record.relationship.trim();
  const normalizedRawRelationship = rawRelationship.toLocaleLowerCase();
  const customRelationship =
    relationship === 'other' && normalizedRawRelationship !== 'other' ? rawRelationship : undefined;

  return {
    id: String(record.id),
    name: record.name,
    relationship,
    ...(customRelationship ? { customRelationship } : {}),
    gender: normalizeGender(record.gender),
    ...(record.birthday ? { birthday: record.birthday } : {}),
    ...(record.notes ? { notes: record.notes } : {}),
    createdAt: record.createdAt,
    updatedAt: record.createdAt,
  };
};

const toBackendPayload = (payload: CreateRecipientPayload) => {
  const customRelationship = payload.customRelationship?.trim();
  const relationship =
    customRelationship && customRelationship.length > 0
      ? customRelationship
      : payload.relationship.toUpperCase();
  return {
    userId: getStoredUserId(),
    name: payload.name,
    relationship,
    ...(payload.gender ? { gender: payload.gender.toUpperCase() } : {}),
    ...(payload.birthday ? { birthday: payload.birthday } : {}),
    ...(payload.notes ? { notes: payload.notes } : {}),
  };
};

/** Tập hợp các hàm gọi API liên quan đến người nhận quà */
export const recipientApi = {
  /**
   * Lấy danh sách tất cả người nhận của user hiện tại.
   *
   * @returns Danh sách người nhận kèm thông tin phân trang.
   */
  async getAll(): Promise<Recipient[]> {
    const userId = getStoredUserId();
    const response = await axiosClient.get<BackendRecipient[]>(`/v1/recipients?userId=${userId}`);
    return response.data.map(toRecipient);
  },

  /**
   * Lấy thông tin chi tiết của 1 người nhận theo ID.
   *
   * @param id - ID của người nhận cần lấy.
   * @returns Thông tin chi tiết người nhận.
   */
  async getById(id: string): Promise<Recipient> {
    const response = await axiosClient.get<BackendRecipient>(`/v1/recipients/${id}`);
    return toRecipient(response.data);
  },

  /**
   * Tạo người nhận mới.
   *
   * @param payload - Dữ liệu form người nhận.
   * @returns Người nhận vừa được tạo từ server.
   */
  async create(payload: CreateRecipientPayload): Promise<Recipient> {
    const response = await axiosClient.post<BackendRecipient>(
      '/v1/recipients',
      toBackendPayload(payload),
    );
    return toRecipient(response.data);
  },

  /**
   * Xóa người nhận theo ID.
   *
   * @param id - ID của người nhận cần xóa.
   */
  async remove(id: string): Promise<void> {
    await axiosClient.delete(`/v1/recipients/${id}`);
  },
};
