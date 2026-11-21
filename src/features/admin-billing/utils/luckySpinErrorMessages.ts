import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';

const LUCKY_SPIN_ERROR_MESSAGES: Record<string, string> = {
  LUCKY_SPIN_TOTAL_PROBABILITY_EXCEEDED:
    'Tổng tỉ lệ các ô đang bật của một vòng quay không được vượt quá 100%',
  LUCKY_SPIN_TOTAL_PROBABILITY_NOT_100:
    'Chỉ xuất bản được khi tổng tỉ lệ các ô đang bật của vòng quay bằng đúng 100%',
  LUCKY_SPIN_DRAFT_WHEEL_LIMIT_REACHED:
    'Đã đạt số vòng quay nháp tối đa. Hãy xóa hoặc xuất bản một vòng quay nháp trước khi thêm mới',
  LUCKY_SPIN_DRAFT_VERSION_REQUIRED:
    'Có nhiều vòng quay nháp, cần chọn vòng quay cụ thể để xuất bản',
  INVALID_LUCKY_SPIN_WHEEL_SLOTS:
    'Danh sách ô thưởng của vòng quay không hợp lệ (cần từ 1 đến 20 ô)',
  LUCKY_SPIN_CONFIG_NOT_FOUND: 'Không tìm thấy vòng quay này, có thể đã bị xóa',
  LUCKY_SPIN_PUBLISHED_IMMUTABLE:
    'Vòng quay đã xuất bản hoặc đã lưu trữ chỉ được xem, không thể chỉnh sửa hay xóa',
  LUCKY_SPIN_NO_DRAFT_TO_PUBLISH: 'Không có vòng quay nháp nào để xuất bản',
  LUCKY_SPIN_EMPTY_ACTIVE_SLOTS: 'Vòng quay cần ít nhất 1 ô thưởng đang bật',
  LUCKY_SPIN_VERSION_CONFLICT:
    'Dữ liệu vòng quay vừa được thay đổi ở nơi khác, đã tải lại bản mới nhất',
  INVALID_LUCKY_SPIN_WEIGHT: 'Tỉ lệ của ô thưởng phải lớn hơn 0% và không quá 100%',
  INVALID_LUCKY_SPIN_REWARD_TYPE: 'Loại phần thưởng không hợp lệ',
  INVALID_LUCKY_SPIN_COIN_REWARD: 'Ô thưởng xu bắt buộc số xu lớn hơn 0',
  INVALID_LUCKY_SPIN_EXTRA_SPIN_COUNT: 'Ô thêm lượt quay bắt buộc số lượt lớn hơn 0',
  INVALID_LUCKY_SPIN_NONE_REWARD: 'Ô không trúng thưởng không được kèm xu, lượt quay hay voucher',
  LUCKY_SPIN_VOUCHER_NOT_FOUND: 'Không tìm thấy voucher đã chọn cho ô thưởng',
  LUCKY_SPIN_VOUCHER_NOT_ACTIVE: 'Voucher đã chọn không còn hoạt động',
  LUCKY_SPIN_VOUCHER_OUT_OF_STOCK: 'Voucher đã chọn đã hết mã',
  INVALID_LUCKY_SPIN_CONFIG_BOUNDS: 'Thông số cấu hình vòng quay nằm ngoài giới hạn cho phép',
  PAID_SPIN_POLICY_NOT_ENABLED:
    'Hệ thống không cho phép quay bằng xu; người dùng chỉ được quay bằng lượt miễn phí theo gói đăng ký',
};

/**
 * Resolves a Vietnamese admin message for a Lucky Spin API error code.
 *
 * @param errorCode - Backend `errorCode` (case-insensitive).
 * @returns Mapped Vietnamese message or `null` when the code is unknown.
 */
export const getAdminLuckySpinErrorMessage = (errorCode: string): string | null =>
  LUCKY_SPIN_ERROR_MESSAGES[errorCode.trim().toUpperCase()] ?? null;

/**
 * Replaces the message of a Lucky Spin API error with its Vietnamese mapping when the code is known.
 *
 * @param err - Normalized Billing API error.
 * @returns Error with localized `message`.
 */
export const localizeAdminLuckySpinError = (err: BillingApiErrorInfo): BillingApiErrorInfo => {
  const mapped = getAdminLuckySpinErrorMessage(err.errorCode);
  return mapped ? { ...err, message: mapped } : err;
};
