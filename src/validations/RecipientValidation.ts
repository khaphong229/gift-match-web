/**
 * Zod validation schema cho form tạo/chỉnh sửa Người Nhận Quà.
 *
 * Schema này được dùng cùng với React Hook Form + zodResolver
 * để validate dữ liệu phía client trước khi gửi lên server.
 */

import * as z from 'zod';

export const RecipientValidation = z.object({
  /**
   * Tên người nhận — bắt buộc, từ 2 đến 50 ký tự.
   */
  name: z
    .string()
    .min(2, { message: 'Tên phải có ít nhất 2 ký tự' })
    .max(50, { message: 'Tên không được vượt quá 50 ký tự' }),

  /**
   * Mối quan hệ — bắt buộc chọn 1 trong 4 giá trị hợp lệ.
   * Zod v4: z.enum nhận object (key = value) thay vì array.
   */
  relationship: z.enum({
    friend: 'friend',
    family: 'family',
    colleague: 'colleague',
    teacher: 'teacher',
    other: 'other',
  }),

  gender: z
    .enum({
      female: 'female',
      male: 'male',
      other: 'other',
    })
    .optional()
    .or(z.literal('')),

  /**
   * Ngày sinh — tùy chọn, định dạng ISO 8601 (YYYY-MM-DD).
   * Nếu cung cấp, phải là chuỗi ngày hợp lệ.
   */
  birthday: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/u, { message: 'Ngày sinh phải theo định dạng YYYY-MM-DD' })
    .optional()
    .or(z.literal('')),

  /**
   * Ghi chú thêm — tùy chọn, tối đa 200 ký tự.
   */
  notes: z.string().max(200, { message: 'Ghi chú không được vượt quá 200 ký tự' }).optional(),
});

/** Kiểu TypeScript được infer từ schema — dùng cho useForm */
export type RecipientFormValues = z.infer<typeof RecipientValidation>;
