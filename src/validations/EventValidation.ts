/**
 * Zod validation schema cho Form Tạo / Chỉnh sửa Sự kiện nhắc quà (M06).
 */

import * as z from 'zod';

export const EventValidation = z.object({
  recipientId: z.number().int().min(0, { message: 'Vui lòng chọn người nhận' }),
  recipientNameSnapshot: z.string().min(1, { message: 'Tên người nhận không được để trống' }),
  recipientRelationship: z.string().optional(),
  title: z
    .string()
    .min(1, { message: 'Tên sự kiện không được để trống' })
    .max(60, { message: 'Tên sự kiện tối đa 60 ký tự' }),
  eventType: z.string().min(1, { message: 'Vui lòng chọn loại sự kiện' }),
  calendarType: z.enum({
    SOLAR: 'SOLAR',
    LUNAR: 'LUNAR',
  }),
  eventDay: z
    .number()
    .int()
    .min(1, { message: 'Ngày phải từ 1 đến 31' })
    .max(31, { message: 'Ngày không hợp lệ' }),
  eventMonth: z
    .number()
    .int()
    .min(1, { message: 'Tháng phải từ 1 đến 12' })
    .max(12, { message: 'Tháng không hợp lệ' }),
  eventYear: z.number().int().min(1900).max(2100).optional().nullable(),
  isLeapLunarMonth: z.boolean(),
  repeatYearly: z.boolean(),
  remindDaysBefore: z
    .array(z.number().int())
    .min(1, { message: 'Vui lòng chọn ít nhất 1 mốc nhắc trước' }),
  remindTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/u, {
    message: 'Giờ nhắc phải theo định dạng hh:mm',
  }),
  notifyChannels: z
    .array(z.string())
    .min(1, { message: 'Vui lòng chọn ít nhất 1 kênh nhắc' }),
  notes: z.string().max(200, { message: 'Ghi chú tối đa 200 ký tự' }).optional(),
});

export type EventFormValues = z.infer<typeof EventValidation>;
