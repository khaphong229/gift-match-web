/**
 * API Service cho feature Calendar & Reminder (M06).
 * Giao tiếp qua axiosClient tới API Gateway /api/v1/events.
 */

import * as z from 'zod';
import { axiosClient } from '@/libs/AxiosClient';
import type { CreateEventPayload, ReminderEvent, UpdateEventPayload } from '../types';

const reminderEventListSchema = z.array(
  z.looseObject({
    id: z.number(),
    userId: z.number(),
    recipientId: z.number(),
    recipientNameSnapshot: z.string(),
    title: z.string(),
    eventType: z.string(),
    calendarType: z.enum({ SOLAR: 'SOLAR', LUNAR: 'LUNAR' }),
    eventDay: z.number(),
    eventMonth: z.number(),
    repeatYearly: z.boolean(),
    nextOccurrenceSolar: z.string(),
    remindDaysBefore: z.array(z.number()),
    remindTime: z.string(),
    notifyChannels: z.array(z.string()),
    isActive: z.boolean(),
  }),
);

const parseEventList = (data: unknown): ReminderEvent[] => {
  const parsed = reminderEventListSchema.safeParse(data);
  if (parsed.success) {
    return parsed.data;
  }

  if (data && typeof data === 'object') {
    if ('data' in data) {
      return parseEventList(data.data);
    }
    if ('items' in data) {
      return parseEventList(data.items);
    }
  }

  throw new Error('Dữ liệu danh sách sự kiện không hợp lệ');
};

export const calendarApi = {
  /**
   * Lấy danh sách sự kiện
   * @param params Bộ lọc theo userId, month, recipientId
   * @returns Danh sách sự kiện
   */
  async getEvents(params?: {
    userId?: number;
    month?: number;
    recipientId?: number;
  }): Promise<ReminderEvent[]> {
    const res = await axiosClient.get<unknown>('/v1/events', {
      params,
    });
    return parseEventList(res.data);
  },

  /**
   * Lấy danh sách sự kiện sắp tới (đã sắp xếp theo số ngày còn lại)
   * @param userId ID người dùng
   * @returns Danh sách sự kiện sắp tới
   */
  async getUpcomingEvents(userId?: number): Promise<ReminderEvent[]> {
    const res = await axiosClient.get<unknown>('/v1/events/upcoming', {
      params: userId ? { userId } : undefined,
    });
    return parseEventList(res.data);
  },

  /**
   * Xem chi tiết sự kiện
   * @param id ID sự kiện
   * @returns Chi tiết sự kiện
   */
  async getById(id: number): Promise<ReminderEvent> {
    const res = await axiosClient.get<ReminderEvent>(`/v1/events/${id}`);
    return res.data;
  },

  /**
   * Tạo mới sự kiện nhắc quà
   * @param payload Dữ liệu tạo sự kiện
   * @returns Sự kiện vừa tạo
   */
  async create(payload: CreateEventPayload): Promise<ReminderEvent> {
    const res = await axiosClient.post<ReminderEvent>('/v1/events', payload);
    return res.data;
  },

  /**
   * Cập nhật sự kiện
   * @param id ID sự kiện
   * @param payload Dữ liệu cập nhật
   * @returns Sự kiện đã cập nhật
   */
  async update(id: number, payload: UpdateEventPayload): Promise<ReminderEvent> {
    const res = await axiosClient.patch<ReminderEvent>(`/v1/events/${id}`, payload);
    return res.data;
  },

  /**
   * Xoá sự kiện
   * @param id ID sự kiện
   * @returns Kết quả xoá
   */
  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const res = await axiosClient.delete<{ deleted: boolean; id: number }>(`/v1/events/${id}`);
    return res.data;
  },
};
