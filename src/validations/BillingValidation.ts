/**
 * Zod v4 validation schemas cho phân hệ Billing & Subscription (Checkout QR payOS & Start Trial).
 *
 * Dùng kết hợp với React Hook Form và zodResolver ở phía client.
 * Toàn bộ thanh toán nâng cấp và gia hạn gói qua mã QR (`BANK_TRANSFER`) đều đi qua cổng `PAYOS`.
 */

import * as z from 'zod';

/**
 * Schema xác thực biểu mẫu tạo đơn thanh toán gói cao cấp (`POST /subscriptions/checkout`).
 *
 * Ràng buộc nghiệp vụ SVC-5:
 * - Gói miễn phí (`FREE`) không được phép thanh toán.
 * - `provider` chuẩn hóa duy nhất `'PAYOS'`.
 * - `paymentMethod` chuẩn hóa duy nhất `'BANK_TRANSFER'` (thanh toán qua mã QR payOS).
 */
export const BillingCheckoutValidation = z.object({
  /** Mã gói trả phí người dùng đăng ký hoặc gia hạn (ví dụ: PRO_MONTHLY, PRO_YEARLY) */
  planCode: z
    .string()
    .trim()
    .min(1, { message: 'Vui lòng chọn gói nâng cấp' })
    .refine((value) => value.toUpperCase() !== 'FREE', {
      message: 'Không thể thanh toán gói miễn phí',
    }),

  /** Phương thức thanh toán duy nhất qua mã QR payOS */
  paymentMethod: z.literal('BANK_TRANSFER'),

  /** Cổng thanh toán chuẩn hóa duy nhất của hệ thống */
  provider: z.literal('PAYOS'),

  /** Cờ xác định đây là đơn gia hạn chủ động cho gói đang sử dụng */
  isRenewal: z.boolean().optional(),

  /** Mã ưu đãi / voucher tùy chọn (chỉ gồm chữ, số, gạch ngang, gạch dưới; tối đa 64 ký tự) */
  couponCode: z
    .string()
    .trim()
    .max(64, { message: 'Mã giảm giá tối đa 64 ký tự' })
    .regex(/^[A-Za-z0-9_-]*$/u, {
      message: 'Mã giảm giá chỉ gồm chữ cái, số, dấu gạch ngang hoặc gạch dưới',
    })
    .optional(),
});

/**
 * Schema xác thực biểu mẫu kích hoạt gói dùng thử (`POST /subscriptions/trial`).
 * Sau khi kết thúc dùng thử, gói không tự động gia hạn; người dùng nhận email nhắc trước 3 ngày
 * và chủ động thanh toán QR payOS nếu muốn tiếp tục.
 */
export const StartTrialValidation = z.object({
  /** Mã gói trả phí đăng ký dùng thử (ví dụ: PRO_MONTHLY, PRO_YEARLY) */
  planCode: z
    .string()
    .trim()
    .min(1, { message: 'Vui lòng chọn gói dùng thử' })
    .refine((value) => value.toUpperCase() !== 'FREE', {
      message: 'Gói miễn phí không hỗ trợ dùng thử',
    }),
});

/** Kiểu dữ liệu form suy diễn trực tiếp từ StartTrialValidation */
export type StartTrialFormValues = z.infer<typeof StartTrialValidation>;
