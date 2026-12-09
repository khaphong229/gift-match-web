/**
 * Các schema Zod v4 kiểm tra biểu mẫu số xu quy đổi/rút tiền, biểu mẫu thêm tài khoản
 * ngân hàng thụ hưởng (bảo toàn số `0` đầu cho `bankBin` và `accountNumber`), cùng bộ lọc lịch sử rút tiền.
 */

import * as z from 'zod';
import type { ConversionRateResponseDto } from '@/features/wallet/types/withdrawal.types';
import { estimateConversionBreakdown } from '@/features/wallet/types/withdrawal.types';

/**
 * Curated popular Napas bank descriptor for quick selection in `WithdrawalBankAccountsStep`.
 *
 * @public
 */
export type PopularVietnamBankOption = {
  shortName: string;
  bankName: string;
  bankBin: string;
  bankCode?: string;
  logoUrl?: string | null;
};

/**
 * Popular Vietnam Napas banks with string BINs preserved verbatim.
 */
export const POPULAR_VIETNAM_BANKS: readonly PopularVietnamBankOption[] = [
  {
    shortName: 'Vietcombank',
    bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam',
    bankBin: '970436',
  },
  {
    shortName: 'VietinBank',
    bankName: 'Ngân hàng TMCP Công thương Việt Nam',
    bankBin: '970415',
  },
  {
    shortName: 'BIDV',
    bankName: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam',
    bankBin: '970418',
  },
  {
    shortName: 'Techcombank',
    bankName: 'Ngân hàng TMCP Kỹ thương Việt Nam',
    bankBin: '970407',
  },
  {
    shortName: 'MB Bank',
    bankName: 'Ngân hàng TMCP Quân đội',
    bankBin: '970422',
  },
  {
    shortName: 'ACB',
    bankName: 'Ngân hàng TMCP Á Châu',
    bankBin: '970416',
  },
  {
    shortName: 'VPBank',
    bankName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng',
    bankBin: '970432',
  },
  {
    shortName: 'TPBank',
    bankName: 'Ngân hàng TMCP Tiên Phong',
    bankBin: '970423',
  },
  {
    shortName: 'Sacombank',
    bankName: 'Ngân hàng TMCP Sài Gòn Thương Tín',
    bankBin: '970403',
  },
  {
    shortName: 'Agribank',
    bankName: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam',
    bankBin: '970405',
  },
  {
    shortName: 'VIB',
    bankName: 'Ngân hàng TMCP Quốc tế Việt Nam',
    bankBin: '970441',
  },
  {
    shortName: 'HDBank',
    bankName: 'Ngân hàng TMCP Phát triển TP.HCM',
    bankBin: '970437',
  },
  {
    shortName: 'SHB',
    bankName: 'Ngân hàng TMCP Sài Gòn - Hà Nội',
    bankBin: '970443',
  },
  {
    shortName: 'OCB',
    bankName: 'Ngân hàng TMCP Phương Đông',
    bankBin: '970448',
  },
  {
    shortName: 'MSB',
    bankName: 'Ngân hàng TMCP Hàng Hải Việt Nam',
    bankBin: '970426',
  },
  {
    shortName: 'LPBank',
    bankName: 'Ngân hàng TMCP Lộc Phát Việt Nam',
    bankBin: '970449',
  },
  {
    shortName: 'SeABank',
    bankName: 'Ngân hàng TMCP Đông Nam Á',
    bankBin: '970440',
  },
  {
    shortName: 'Cake by VPBank',
    bankName: 'Ngân hàng số Cake by VPBank',
    bankBin: '546034',
  },
];

/**
 * Normalizes a Vietnamese beneficiary account holder name to uppercase ASCII without diacritics.
 *
 * @param raw - Raw account holder name entered by the user.
 * @returns Trimmed, accent-free uppercase account name with collapsed spaces.
 */
export const normalizeBankAccountHolderName = (raw: string): string =>
  raw
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'D')
    .replaceAll(/\s+/gu, ' ')
    .trim()
    .toUpperCase();

/**
 * Validates a bank BIN string (`6–12` digits) while strictly preserving leading zeros (`'0...'`).
 */
export const BankBinSchema = z
  .string()
  .trim()
  .regex(/^\d{6,12}$/u, {
    message: 'Mã BIN ngân hàng gồm 6–12 chữ số',
  });

/**
 * Minimum allowed digit count for a Vietnam beneficiary bank account number.
 */
export const BANK_ACCOUNT_NUMBER_MIN_LENGTH = 6;

/**
 * Maximum allowed digit count for a Vietnam beneficiary bank account number (Napas/VietQR standard).
 */
export const BANK_ACCOUNT_NUMBER_MAX_LENGTH = 20;

/**
 * Validates a bank account number string (`6–20` digits) preserving leading zeros.
 */
const bankAccountNumberSchema = z
  .string()
  .trim()
  .min(BANK_ACCOUNT_NUMBER_MIN_LENGTH, {
    message: `Số tài khoản gồm ${BANK_ACCOUNT_NUMBER_MIN_LENGTH}–${BANK_ACCOUNT_NUMBER_MAX_LENGTH} chữ số`,
  })
  .max(BANK_ACCOUNT_NUMBER_MAX_LENGTH, {
    message: `Số tài khoản tối đa ${BANK_ACCOUNT_NUMBER_MAX_LENGTH} chữ số`,
  })
  .regex(/^\d+$/u, {
    message: 'Số tài khoản chỉ gồm các chữ số liền nhau',
  });

/**
 * Validates and normalizes the beneficiary account holder name (`2–120` uppercase Latin characters).
 */
const bankAccountHolderSchema = z
  .string()
  .transform(normalizeBankAccountHolderName)
  .refine((val) => val.length >= 2 && val.length <= 120, {
    message: 'Tên chủ tài khoản phải từ 2–120 ký tự',
  })
  .refine((val) => /^[A-Z0-9 .'-]+$/u.test(val), {
    message: 'Tên chủ tài khoản chỉ gồm chữ cái không dấu và khoảng trắng',
  });

/**
 * Validates the Add Beneficiary Bank Account form (`POST /wallet/bank-accounts`).
 */
export const AddBankAccountValidation = z.object({
  bankBin: BankBinSchema,
  bankName: z
    .string()
    .trim()
    .min(2, { message: 'Tên ngân hàng phải từ 2 ký tự' })
    .max(120, { message: 'Tên ngân hàng tối đa 120 ký tự' }),
  accountName: bankAccountHolderSchema,
  accountNumber: bankAccountNumberSchema,
});

/**
 * Form value type inferred from `AddBankAccountValidation`.
 *
 * @public
 */
export type AddBankAccountFormValues = z.infer<typeof AddBankAccountValidation>;

/**
 * Dynamic policy bounds used to validate Gift Coin conversion/withdrawal amounts.
 *
 * @public
 */
export type WithdrawalCoinBounds = {
  minCoinAmount: number;
  maxCoinAmount: number;
  withdrawableCoinBalance: number;
  minNetVnd?: number;
  rate?: Pick<
    ConversionRateResponseDto,
    'coinUnit' | 'vndUnit' | 'roundingMode' | 'feeType' | 'flatFeeVnd' | 'feeBps'
  >;
};

/**
 * Builds a Zod schema validating a positive integer coin withdrawal amount against active policy limits.
 *
 * @param bounds - Active min/max coin limits, withdrawable balance, and optional net VND rule.
 * @returns Configured Zod number schema.
 */
export const createWithdrawalCoinAmountSchema = (bounds: WithdrawalCoinBounds) =>
  z
    .number()
    .int({ message: 'Số xu quy đổi phải là số nguyên' })
    .positive({ message: 'Số xu quy đổi phải lớn hơn 0' })
    .superRefine((coinAmount, ctx) => {
      if (coinAmount < bounds.minCoinAmount) {
        ctx.addIssue({
          code: 'custom',
          message: `Tối thiểu ${bounds.minCoinAmount} xu mỗi lần rút`,
        });
        return;
      }

      if (bounds.maxCoinAmount > 0 && coinAmount > bounds.maxCoinAmount) {
        ctx.addIssue({
          code: 'custom',
          message: `Tối đa ${bounds.maxCoinAmount} xu mỗi lần rút`,
        });
        return;
      }

      if (coinAmount > bounds.withdrawableCoinBalance) {
        ctx.addIssue({
          code: 'custom',
          message: 'Vượt quá số dư xu được phép rút thành tiền',
        });
        return;
      }

      if (bounds.rate && typeof bounds.minNetVnd === 'number' && bounds.minNetVnd > 0) {
        const preview = estimateConversionBreakdown(coinAmount, bounds.rate);
        if (preview.netVnd < bounds.minNetVnd) {
          ctx.addIssue({
            code: 'custom',
            message: 'Tiền thực nhận sau phí chưa đạt mức tối thiểu',
          });
        }
      }
    });

/**
 * Parses a user-typed coin amount string (ignoring thousand dots/spaces) into a positive integer or `null`.
 *
 * @param raw - Raw text from the coin amount input field.
 * @returns Positive integer coin amount, or `null` when empty or invalid.
 */
export const parseCoinAmountInput = (raw: string): number | null => {
  const cleaned = raw.replaceAll(/[\s.]/gu, '').trim();
  if (!/^\d+$/u.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
};

/**
 * Validates the withdrawal history status filter (`ALL` or `WithdrawalStatus`).
 */
export const WithdrawalStatusFilterSchema = z.enum({
  ALL: 'ALL',
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  AUTO_REJECTED: 'AUTO_REJECTED',
  PROCESSING_PAYOUT: 'PROCESSING_PAYOUT',
  PAID: 'PAID',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
});
