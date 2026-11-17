/**
 * Zod v4 validation schemas cho phân hệ Billing & Subscription (Checkout & Start Trial).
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

/**
 * Schema xác thực biểu mẫu kích hoạt gói dùng thử (`POST /subscriptions/trial`).
 *
 * Ràng buộc nghiệp vụ SVC-5: nếu `autoRenewAfterTrial = true`, bắt buộc người dùng
 * phải xác nhận `trialAutoRenewConsent = true` và cung cấp `mandateId` đang hoạt động.
 */
export const StartTrialValidation = z
  .object({
    /** Mã gói trả phí đăng ký dùng thử (ví dụ: PLUS_MONTHLY, PRO_MONTHLY) */
    planCode: z
      .string()
      .trim()
      .min(1, { message: 'Vui lòng chọn gói dùng thử' })
      .refine((value) => value.toUpperCase() !== 'FREE', {
        message: 'Gói miễn phí không hỗ trợ dùng thử',
      }),

    /** Tùy chọn tự động gia hạn sang gói trả phí sau khi hết thời gian dùng thử */
    autoRenewAfterTrial: z.boolean(),

    /** Xác nhận đồng ý điều khoản tự động trích nợ sau dùng thử */
    trialAutoRenewConsent: z.boolean(),

    /** Mã ủy quyền trích nợ tự động (Direct Debit Mandate) đang ở trạng thái ACTIVE */
    mandateId: z
      .string()
      .trim()
      .max(120, { message: 'Mã ủy quyền thanh toán tối đa 120 ký tự' })
      .optional(),
  })
  .superRefine((values, ctx) => {
    if (!values.autoRenewAfterTrial) {
      return;
    }

    if (!values.trialAutoRenewConsent) {
      ctx.addIssue({
        code: 'custom',
        path: ['trialAutoRenewConsent'],
        message: 'Bạn cần đồng ý tự động gia hạn sau khi kết thúc dùng thử',
      });
    }

    if (!values.mandateId || values.mandateId.trim().length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['mandateId'],
        message: 'Vui lòng nhập mã ủy quyền thanh toán (Mandate) đang hoạt động',
      });
    }
  });

/** Kiểu dữ liệu form suy diễn trực tiếp từ StartTrialValidation */
export type StartTrialFormValues = z.infer<typeof StartTrialValidation>;
