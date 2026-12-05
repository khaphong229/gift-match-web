/**
 * API Service cho feature Recipient (Người Nhận Quà).
 *
 * Tất cả HTTP calls liên quan đến người nhận đều đi qua đây.
 * Dùng axiosClient đã được cấu hình sẵn (base URL, timeout, interceptors).
 *
 * Chủ sở hữu hồ sơ lấy từ JWT phía backend nên không gửi `userId`.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  CreateRecipientPayload,
  Recipient,
  RecipientGender,
  RecipientRelationship,
} from '../types';
import { isRelationshipCode, RELATIONSHIP_CODE_CATEGORY } from '../utils/recipientOptions';

type BackendRecipient = {
  id: number;
  name: string;
  relationship: string;
  gender?: string;
  birthday?: string | null;
  notes?: string | null;
  ageGroup?: string | null;
  interestSlugs?: string[];
  avoidSlugs?: string[];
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
  const rawRelationship = record.relationship.trim();
  const normalizedRawRelationship = rawRelationship.toLocaleLowerCase();
  const relationshipCode = isRelationshipCode(normalizedRawRelationship)
    ? normalizedRawRelationship
    : undefined;
  const relationship = relationshipCode
    ? RELATIONSHIP_CODE_CATEGORY[relationshipCode]
    : normalizeRelationship(record.relationship);
  const customRelationship =
    !relationshipCode && relationship === 'other' && normalizedRawRelationship !== 'other'
      ? rawRelationship
      : undefined;

  return {
    id: String(record.id),
    name: record.name,
    relationship,
    ...(relationshipCode ? { relationshipCode } : {}),
    ...(customRelationship ? { customRelationship } : {}),
    gender: normalizeGender(record.gender),
    ...(record.ageGroup ? { ageGroup: record.ageGroup } : {}),
    ...(record.interestSlugs?.length ? { interestSlugs: record.interestSlugs } : {}),
    ...(record.avoidSlugs?.length ? { avoidSlugs: record.avoidSlugs } : {}),
    ...(record.birthday ? { birthday: record.birthday } : {}),
    ...(record.notes ? { notes: record.notes } : {}),
    createdAt: record.createdAt,
    updatedAt: record.createdAt,
  };
};

const toBackendRelationship = (payload: CreateRecipientPayload) => {
  const customRelationship = payload.customRelationship?.trim();
  if (customRelationship) {
    return customRelationship;
  }
  return (payload.relationshipCode ?? payload.relationship).toUpperCase();
};

const toBackendPayload = (payload: CreateRecipientPayload) => ({
  name: payload.name,
  relationship: toBackendRelationship(payload),
  ...(payload.gender ? { gender: payload.gender.toUpperCase() } : {}),
  ...(payload.ageGroup ? { ageGroup: payload.ageGroup } : {}),
  ...(payload.interestSlugs?.length ? { interestSlugs: payload.interestSlugs } : {}),
  ...(payload.avoidSlugs?.length ? { avoidSlugs: payload.avoidSlugs } : {}),
  ...(payload.birthday ? { birthday: payload.birthday } : {}),
  ...(payload.notes ? { notes: payload.notes } : {}),
});

/**
 * Payload cập nhật: trường tùy chọn bỏ trống gửi `null` để backend xóa giá trị cũ.
 *
 * @param payload - Dữ liệu form người nhận sau khi sửa.
 * @returns Body gửi lên `PUT /recipients/:id`.
 */
const toBackendUpdatePayload = (payload: CreateRecipientPayload) => ({
  name: payload.name,
  relationship: toBackendRelationship(payload),
  gender: payload.gender ? payload.gender.toUpperCase() : null,
  ageGroup: payload.ageGroup ?? null,
  interestSlugs: payload.interestSlugs ?? [],
  avoidSlugs: payload.avoidSlugs ?? [],
  birthday: payload.birthday ?? null,
  notes: payload.notes ?? null,
});

/** Tập hợp các hàm gọi API liên quan đến người nhận quà */
export const recipientApi = {
  /**
   * Lấy danh sách tất cả người nhận của user hiện tại.
   *
   * @returns Danh sách người nhận kèm thông tin phân trang.
   */
  async getAll(): Promise<Recipient[]> {
    const response = await axiosClient.get<BackendRecipient[]>('/v1/recipients');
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
   * Cập nhật toàn bộ thông tin người nhận từ form sửa.
   *
   * @param id - ID của người nhận cần cập nhật.
   * @param payload - Dữ liệu form người nhận sau khi sửa.
   * @returns Người nhận sau khi cập nhật.
   */
  async update(id: string, payload: CreateRecipientPayload): Promise<Recipient> {
    const response = await axiosClient.put<BackendRecipient>(
      `/v1/recipients/${id}`,
      toBackendUpdatePayload(payload),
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
