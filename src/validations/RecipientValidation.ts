/**
 * Zod validation schema cho form thêm Người Nhận Quà.
 *
 * Form dùng state thường; khi submit gọi `validateRecipientForm` để lấy dữ liệu sạch
 * hoặc thông báo lỗi đầu tiên của từng trường.
 */

import * as z from 'zod';

const RecipientValidation = z
  .object({
    /** Tên gọi — bắt buộc, từ 2 đến 50 ký tự. */
    name: z
      .string()
      .trim()
      .min(2, { message: 'Tên phải có ít nhất 2 ký tự' })
      .max(50, { message: 'Tên không được vượt quá 50 ký tự' }),

    /** Ngày sinh — tùy chọn, dạng YYYY-MM-DD; hiểu theo `calendarType`. */
    birthday: z.union([
      z.literal(''),
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/u, {
        message: 'Ngày sinh phải theo định dạng YYYY-MM-DD',
      }),
    ]),

    calendarType: z.enum({ SOLAR: 'SOLAR', LUNAR: 'LUNAR' }),

    /** Quan hệ — mã chọn sẵn (vd `mother`) hoặc tên tự nhập. */
    relationship: z
      .string()
      .trim()
      .min(1, { message: 'Chọn quan hệ với người nhận' })
      .max(30, { message: 'Quan hệ không được vượt quá 30 ký tự' }),

    gender: z.enum(
      { female: 'female', male: 'male', other: 'other' },
      { message: 'Chọn giới tính' },
    ),

    ageGroup: z.enum(
      {
        under_18: 'under_18',
        '18_25': '18_25',
        '26_40': '26_40',
        '41_60': '41_60',
        over_60: 'over_60',
      },
      { message: 'Chọn nhóm tuổi' },
    ),

    interestSlugs: z.array(z.string()).max(10, { message: 'Chọn tối đa 10 sở thích' }),

    /** Điều cần tránh — server nhận tối đa 30 tag mỗi loại. */
    avoidSlugs: z.array(z.string()).max(30, { message: 'Chọn tối đa 30 điều cần tránh' }),

    /** Ghi chú — tùy chọn, tối đa 200 ký tự. */
    notes: z.string().trim().max(200, { message: 'Ghi chú không được vượt quá 200 ký tự' }),
  })
  .refine(
    // Server từ chối một tag vừa là sở thích vừa là điều cần tránh
    (values) => !values.interestSlugs.some((slug) => values.avoidSlugs.includes(slug)),
    { message: 'Một mục không thể vừa là sở thích vừa cần tránh', path: ['avoidSlugs'] },
  );

/** Dữ liệu form đã hợp lệ */
export type RecipientFormValues = z.infer<typeof RecipientValidation>;

/** Lỗi đầu tiên của từng trường */
export type RecipientFormErrors = Partial<Record<keyof RecipientFormValues, string>>;

const isRecipientField = (field: PropertyKey): field is keyof RecipientFormValues =>
  typeof field === 'string' && Object.hasOwn(RecipientValidation.shape, field);

/**
 * Kiểm tra dữ liệu form người nhận.
 *
 * @param values - Giá trị đang nhập trên form.
 * @returns Dữ liệu sạch khi hợp lệ, ngược lại là lỗi đầu tiên của từng trường.
 */
export const validateRecipientForm = (values: unknown) => {
  const result = RecipientValidation.safeParse(values);
  if (result.success) {
    return { success: true as const, data: result.data };
  }

  const errors: RecipientFormErrors = {};
  for (const issue of result.error.issues) {
    const [field] = issue.path;
    if (field !== undefined && isRecipientField(field) && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return { success: false as const, errors };
};
