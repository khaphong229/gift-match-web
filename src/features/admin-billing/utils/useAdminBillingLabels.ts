'use client';

/* Ánh xạ tập trung các mã trạng thái, phân loại và hằng số nghiệp vụ của Admin Billing
 * sang nhãn tiếng Việt để không hiển thị chuỗi enum tiếng Anh thô trên giao diện. */

const formatPaymentStatus = (status: string): string => {
  switch (status.toUpperCase()) {
    case 'PAID': {
      return 'Đã thanh toán';
    }
    case 'PAID_PENDING_SYNC': {
      return 'Đã thu - chờ đồng bộ';
    }
    case 'PENDING': {
      return 'Chờ xử lý';
    }
    case 'FAILED': {
      return 'Thất bại';
    }
    case 'EXPIRED': {
      return 'Hết hạn';
    }
    case 'CANCELLED': {
      return 'Đã hủy';
    }
    default: {
      return status;
    }
  }
};

const formatPaymentTxType = (txType: string): string => {
  switch (txType.toUpperCase()) {
    case 'INITIAL': {
      return 'Đăng ký mới';
    }
    case 'RENEWAL': {
      return 'Gia hạn tự động';
    }
    default: {
      return txType;
    }
  }
};

const formatPaymentMethod = (method: string): string => {
  switch (method.toUpperCase()) {
    case 'BANK_TRANSFER': {
      return 'Chuyển khoản ngân hàng';
    }
    case 'DIRECT_DEBIT': {
      return 'Trích nợ tự động';
    }
    default: {
      return method;
    }
  }
};

const formatVideoStatus = (status: string): string => {
  switch (status.toUpperCase()) {
    case 'DRAFT': {
      return 'Bản nháp';
    }
    case 'PUBLISHED': {
      return 'Đã xuất bản';
    }
    case 'PAUSED': {
      return 'Tạm dừng';
    }
    case 'UNPUBLISHED': {
      return 'Đã gỡ xuất bản';
    }
    case 'ARCHIVED': {
      return 'Đã lưu trữ';
    }
    default: {
      return status;
    }
  }
};

const formatSpinRewardType = (rewardType: string): string => {
  switch (rewardType.toUpperCase()) {
    case 'COIN': {
      return 'Xu thưởng';
    }
    case 'VOUCHER': {
      return 'Phiếu ưu đãi';
    }
    case 'EXTRA_SPIN': {
      return 'Thêm lượt quay';
    }
    case 'NONE': {
      return 'Không trúng thưởng';
    }
    default: {
      return rewardType;
    }
  }
};

const formatVoucherStatus = (status: string): string => {
  switch (status.toUpperCase()) {
    case 'ACTIVE': {
      return 'Đang hoạt động';
    }
    case 'DRAFT': {
      return 'Bản nháp';
    }
    case 'PAUSED': {
      return 'Tạm dừng';
    }
    case 'EXPIRED': {
      return 'Hết hạn';
    }
    case 'DEPLETED': {
      return 'Hết mã';
    }
    case 'ARCHIVED': {
      return 'Đã lưu trữ';
    }
    default: {
      return status;
    }
  }
};

const formatVoucherSourceType = (sourceType: string): string => {
  switch (sourceType.toUpperCase()) {
    case 'INTERNAL': {
      return 'Nội bộ hệ thống';
    }
    case 'THIRD_PARTY': {
      return 'Đối tác bên thứ ba';
    }
    default: {
      return sourceType;
    }
  }
};

const formatVoucherDiscountType = (discountType: string): string => {
  switch (discountType.toUpperCase()) {
    case 'PERCENT': {
      return 'Giảm theo phần trăm (%)';
    }
    case 'FIXED_VND': {
      return 'Giảm tiền cố định (VND)';
    }
    case 'GIFT_ITEM': {
      return 'Quà tặng hiện vật';
    }
    default: {
      return discountType;
    }
  }
};

const formatRedemptionStatus = (status: string): string => {
  switch (status.toUpperCase()) {
    case 'ISSUED': {
      return 'Đã cấp mã';
    }
    case 'USED': {
      return 'Đã sử dụng';
    }
    case 'EXPIRED': {
      return 'Hết hạn';
    }
    case 'REVOKED': {
      return 'Đã thu hồi';
    }
    default: {
      return status;
    }
  }
};

const formatFeeType = (feeType: string): string => {
  switch (feeType.toUpperCase()) {
    case 'FLAT': {
      return 'Phí cố định';
    }
    case 'BPS': {
      return 'Phí theo tỉ lệ (điểm cơ bản)';
    }
    case 'FLAT_PLUS_BPS': {
      return 'Kết hợp phí cố định và tỉ lệ';
    }
    default: {
      return feeType;
    }
  }
};

const formatWithdrawalStatus = (status: string): string => {
  switch (status.toUpperCase()) {
    case 'PENDING': {
      return 'Chờ duyệt';
    }
    case 'APPROVED': {
      return 'Đã duyệt';
    }
    case 'PROCESSING_PAYOUT': {
      return 'Đang chi trả';
    }
    case 'PAID': {
      return 'Đã chi trả';
    }
    case 'REJECTED': {
      return 'Đã từ chối';
    }
    case 'AUTO_REJECTED': {
      return 'Tự động từ chối';
    }
    case 'FAILED': {
      return 'Thất bại';
    }
    case 'CANCELLED': {
      return 'Đã hủy';
    }
    default: {
      return status;
    }
  }
};

const formatLedgerType = (type: string): string => {
  switch (type.toUpperCase()) {
    case 'CREDIT': {
      return 'Cộng xu (+)';
    }
    case 'DEBIT': {
      return 'Trừ xu (-)';
    }
    default: {
      return type;
    }
  }
};

const formatReferralStatus = (status: string): string => {
  switch (status.toUpperCase()) {
    case 'REWARDED': {
      return 'Đã cộng thưởng';
    }
    case 'PENDING_ELIGIBILITY': {
      return 'Chờ đủ điều kiện';
    }
    case 'POLICY_BLOCKED': {
      return 'Chặn theo chính sách';
    }
    case 'EXPIRED': {
      return 'Hết hạn';
    }
    default: {
      return status;
    }
  }
};

const formatReferralStage = (stage: string): string => {
  switch (stage.toUpperCase()) {
    case 'APPLIED': {
      return 'Đã áp dụng mã giới thiệu';
    }
    case 'REGISTERED': {
      return 'Ngay sau khi đăng ký tài khoản';
    }
    case 'FIRST_QUALIFIED_ACTION': {
      return 'Khi hoàn tất hành động hợp lệ đầu tiên';
    }
    case 'BOTH': {
      return 'Cả khi đăng ký và hoàn tất hành động hợp lệ đầu tiên';
    }
    default: {
      return stage;
    }
  }
};

const formatDeletionMode = (mode: string): string => {
  switch (mode.toUpperCase()) {
    case 'HARD_DELETED': {
      return 'Xóa vĩnh viễn';
    }
    case 'ARCHIVED': {
      return 'Đã lưu trữ';
    }
    case 'SOFT_DELETED': {
      return 'Đã chuyển lưu trữ';
    }
    default: {
      return mode;
    }
  }
};

const ADMIN_BILLING_LABELS = {
  formatPaymentStatus,
  formatPaymentTxType,
  formatPaymentMethod,
  formatVideoStatus,
  formatSpinRewardType,
  formatVoucherStatus,
  formatVoucherSourceType,
  formatVoucherDiscountType,
  formatRedemptionStatus,
  formatFeeType,
  formatWithdrawalStatus,
  formatLedgerType,
  formatReferralStatus,
  formatReferralStage,
  formatDeletionMode,
};

/**
 * Provides Vietnamese label formatters for all Admin Billing status and enum codes.
 *
 * @returns Formatter functions for Admin Billing enums and statuses.
 */
export const useAdminBillingLabels = () => ADMIN_BILLING_LABELS;
