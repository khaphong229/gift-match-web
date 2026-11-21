/**
 * Zod v4 validation schemas cho phân hệ Billing & Subscription (Checkout, Direct Debit & Start Trial).
 *
 * Dùng kết hợp với React Hook Form và zodResolver ở phía client.
 * Toàn bộ thanh toán VietQR (`BANK_TRANSFER`) và Trích nợ tự động (`DIRECT_DEBIT`) đều đi qua `TINGEE`.
 */

import * as z from 'zod';

/**
 * Schema xác thực biểu mẫu tạo đơn thanh toán gói cao cấp (`POST /subscriptions/checkout`).
 *
 * Ràng buộc nghiệp vụ SVC-5:
 * - Gói miễn phí (`FREE`) không được phép thanh toán.
 * - `provider` chuẩn hóa duy nhất `'TINGEE'`.
 * - `autoRenewConsent` chỉ được phép bật (`true`) khi `paymentMethod === 'DIRECT_DEBIT'`.
 * - Khi chọn `DIRECT_DEBIT`, bắt buộc phải có `mandateId` đang hoạt động.
 */
export const BillingCheckoutValidation = z
  .object({
    /** Mã gói trả phí người dùng đăng ký (ví dụ: PLUS_MONTHLY, PRO_MONTHLY) */
    planCode: z
      .string()
      .trim()
      .min(1, { message: 'Vui lòng chọn gói nâng cấp' })
      .refine((value) => value.toUpperCase() !== 'FREE', {
        message: 'Không thể thanh toán gói miễn phí',
      }),

    /** Phương thức thanh toán trên Tingee: chuyển khoản VietQR hoặc trích nợ tự động Direct Debit */
    paymentMethod: z.enum({
      BANK_TRANSFER: 'BANK_TRANSFER',
      DIRECT_DEBIT: 'DIRECT_DEBIT',
    }),

    /** Cổng thanh toán chuẩn hóa duy nhất của hệ thống */
    provider: z.literal('TINGEE'),

    /** Định danh Mandate trích nợ tự động đang hoạt động (bắt buộc khi chọn DIRECT_DEBIT) */
    mandateId: z
      .string()
      .trim()
      .max(120, { message: 'Mã ủy quyền thanh toán tối đa 120 ký tự' })
      .optional(),

    /** Đồng thuận tự động gia hạn chu kỳ tiếp theo (chỉ hợp lệ khi paymentMethod === 'DIRECT_DEBIT') */
    autoRenewConsent: z.boolean(),

    /** Mã ưu đãi / voucher tùy chọn (chỉ gồm chữ, số, gạch ngang; tối đa 20 ký tự) */
    couponCode: z
      .string()
      .trim()
      .max(20, { message: 'Mã giảm giá tối đa 20 ký tự' })
      .regex(/^[A-Za-z0-9-]*$/u, {
        message: 'Mã giảm giá chỉ gồm chữ cái, số hoặc dấu gạch ngang',
      })
      .optional(),
  })
  .superRefine((values, ctx) => {
    if (values.paymentMethod === 'BANK_TRANSFER') {
      if (values.autoRenewConsent) {
        ctx.addIssue({
          code: 'custom',
          path: ['autoRenewConsent'],
          message: 'Tự động gia hạn chỉ áp dụng cho phương thức trích nợ tự động Direct Debit',
        });
      }
      return;
    }

    if (!values.mandateId || values.mandateId.trim().length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['mandateId'],
        message: 'Vui lòng liên kết ngân hàng Direct Debit đang hoạt động trước khi thanh toán',
      });
    }
  });

/** Kiểu dữ liệu form suy diễn trực tiếp từ BillingCheckoutValidation */
export type BillingCheckoutFormValues = z.infer<typeof BillingCheckoutValidation>;

/**
 * Schema xác thực biểu mẫu ủy quyền trích nợ tự động Direct Debit Tingee
 * (`POST /subscriptions/direct-debit/authorize`).
 *
 * Lưu ý quan trọng: `bankBin` là chuỗi chữ số có thể bắt đầu bằng `'0'` (ví dụ `'01202001'`),
 * tuyệt đối giữ nguyên kiểu `string`.
 */
export const DirectDebitAuthorizeValidation = z.object({
  /** Mã BIN ngân hàng dạng chuỗi chữ số (6 đến 12 ký tự số, bảo toàn chữ số 0 ở đầu) */
  bankBin: z
    .string()
    .trim()
    .regex(/^\d{6,12}$/u, { message: 'Vui lòng chọn ngân hàng hỗ trợ hợp lệ' }),

  /** Số điện thoại di động Việt Nam đăng ký tại ngân hàng (03x, 05x, 07x, 08x, 09x hoặc +84...) */
  phone: z
    .string()
    .trim()
    .regex(/^(0|\+84)(3|5|7|8|9)\d{8}$/u, {
      message: 'Số điện thoại Việt Nam không hợp lệ',
    }),

  /** Tên chủ tài khoản ngân hàng (tùy chọn, tối đa 100 ký tự) */
  accountHolderName: z
    .string()
    .trim()
    .max(100, { message: 'Tên chủ tài khoản tối đa 100 ký tự' })
    .optional(),

  /** Xác nhận đồng ý ủy quyền trích nợ tự động qua cổng Tingee */
  consent: z.boolean().refine((value) => value, {
    message: 'Bạn cần đồng ý điều khoản ủy quyền trích nợ tự động',
  }),
});

/** Kiểu dữ liệu form suy diễn trực tiếp từ DirectDebitAuthorizeValidation */
export type DirectDebitAuthorizeFormValues = z.infer<typeof DirectDebitAuthorizeValidation>;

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
