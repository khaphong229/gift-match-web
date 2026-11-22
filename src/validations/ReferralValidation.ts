/**
 * Các schema Zod v4 kiểm tra định dạng mã giới thiệu (`^[A-Za-z0-9_-]{4,32}$`)
 * và thu hẹp kiểu an toàn cho bộ lọc lịch sử giới thiệu, kho đổi quà & túi voucher.
 */

import * as z from 'zod';

const REFERRAL_CODE_PATTERN = /^[A-Za-z0-9_-]{4,32}$/u;

/**
 * Validates a referral code string (`4–32` alphanumeric, hyphen, or underscore characters).
 */
export const ReferralCodeSchema = z.string().trim().regex(REFERRAL_CODE_PATTERN, {
  message: 'Mã giới thiệu gồm 4–32 ký tự chữ, số, dấu gạch ngang hoặc gạch dưới',
});

/**
 * Validates the strict anti-cheat request payload for `POST /referrals/apply`.
 */
export const ApplyReferralValidation = z.object({
  referralCode: ReferralCodeSchema,
});

/**
 * Validates the referral history status filter (`ALL` or backend `ReferralHistoryStatus`).
 */
export const ReferralHistoryStatusFilterSchema = z.enum({
  ALL: 'ALL',
  PENDING_ELIGIBILITY: 'PENDING_ELIGIBILITY',
  REWARDED: 'REWARDED',
  POLICY_BLOCKED: 'POLICY_BLOCKED',
  REJECTED: 'REJECTED',
});

/**
 * Validates the voucher catalog partner source filter (`ALL`, `INTERNAL`, or `THIRD_PARTY`).
 */
export const VoucherSourceFilterSchema = z.enum({
  ALL: 'ALL',
  INTERNAL: 'INTERNAL',
  THIRD_PARTY: 'THIRD_PARTY',
});

/**
 * Validates the owned voucher bag status filter (`ALL`, `ISSUED`, `REDEEMED`, `EXPIRED`, `REVOKED`).
 */
export const OwnedVoucherStatusFilterSchema = z.enum({
  ALL: 'ALL',
  ISSUED: 'ISSUED',
  REDEEMED: 'REDEEMED',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

/**
 * Validates the owned voucher acquisition channel filter (`ALL`, `WALLET_EXCHANGE`, or `LUCKY_SPIN`).
 */
export const OwnedVoucherChannelFilterSchema = z.enum({
  ALL: 'ALL',
  WALLET_EXCHANGE: 'WALLET_EXCHANGE',
  LUCKY_SPIN: 'LUCKY_SPIN',
});

/**
 * Checks whether an optional candidate string conforms to `ReferralCodeSchema`.
 *
 * @param code - Candidate referral code entered by the user.
 * @returns `true` when `code` trims to a valid `4–32` character referral code.
 */
export const isValidReferralCode = (code: string | null | undefined): code is string => {
  if (typeof code !== 'string') {
    return false;
  }

  return ReferralCodeSchema.safeParse(code).success;
};
