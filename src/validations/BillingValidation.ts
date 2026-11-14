/**
 * Zod v4 validation schema cho biểu mẫu thanh toán gói thành viên (Billing Checkout).
 *
 * Dùng kết hợp với React Hook Form và zodResolver ở phía client.
 */

import * as z from 'zod';

export const BillingCheckoutValidation = z.object({
  /** Gói trả phí người dùng đăng ký: theo tháng hoặc theo năm */
  planId: z.enum({
    monthly: 'monthly',
    yearly: 'yearly',
  }),

  /** Phương thức thanh toán khả dụng */
  method: z.enum({
    vietqr: 'vietqr',
    ewallet: 'ewallet',
    card: 'card',
  }),

  /** Mã ưu đãi / voucher tùy chọn (chỉ gồm chữ, số, gạch ngang; tối đa 20 ký tự) */
  couponCode: z
    .string()
    .trim()
    .max(20, { message: 'Mã giảm giá tối đa 20 ký tự' })
    .regex(/^[A-Za-z0-9-]*$/u, { message: 'Mã giảm giá chỉ gồm chữ cái, số hoặc dấu gạch ngang' })
    .optional(),

  /** Tùy chọn bật/tắt tự động gia hạn chu kỳ tiếp theo */
  autoRenew: z.boolean(),
});

/** Kiểu dữ liệu form suy diễn trực tiếp từ BillingCheckoutValidation */
export type BillingCheckoutFormValues = z.infer<typeof BillingCheckoutValidation>;
