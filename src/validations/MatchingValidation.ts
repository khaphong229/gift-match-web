/**
 * Zod Validation Schemas cho feature Matching (Gợi Ý Quà Tặng).
 *
 * Kiểm tra tính hợp lệ của dữ liệu đầu vào:
 * - Tên người nhận (bắt buộc, từ 2 đến 50 ký tự)
 * - Mối quan hệ
 * - Dịp tặng quà
 * - Ngân sách (tối thiểu >= 0, tối đa >= tối thiểu)
 */

import * as z from 'zod';

export const MatchingValidation = z
  .object({
    recipientName: z
      .string()
      .min(2, { message: 'Tên người nhận phải từ 2 ký tự' })
      .max(50, { message: 'Tên người nhận không quá 50 ký tự' }),
    relationship: z.enum(['partner', 'boss', 'friend', 'lover', 'parent', 'colleague', 'other']),
    occasion: z
      .string()
      .min(2, { message: 'Dịp tặng quà phải từ 2 ký tự' })
      .max(50, { message: 'Dịp tặng quà không quá 50 ký tự' }),
    occasionDate: z.string().optional(),
    understandingLevel: z.enum(['new', 'moderate', 'deep']),
    jobTitle: z.string().max(100).optional(),
    estimatedAge: z.number().int().min(1).max(120).optional(),
    birthDate: z.string().optional(),
    interests: z.array(z.string()).default([]),
    avoidNotes: z.string().max(500).optional(),
    meanings: z.array(z.string()).default([]),
    budgetMin: z.number().nonnegative({ message: 'Ngân sách tối thiểu không thể âm' }),
    budgetMax: z.number().positive({ message: 'Ngân sách tối đa phải lớn hơn 0' }),
  })
  .refine((data) => data.budgetMax >= data.budgetMin, {
    message: 'Ngân sách tối đa phải lớn hơn hoặc bằng ngân sách tối thiểu',
    path: ['budgetMax'],
  });

export type MatchingFormValues = z.infer<typeof MatchingValidation>;
