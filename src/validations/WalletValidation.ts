import * as z from 'zod';

const hoChiMinhMonthFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
});

/**
 * Validates a year-month filter string in `YYYY-MM` format within supported calendar bounds.
 */
export const WalletMonthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/u, {
    message: 'Tháng tra cứu phải theo định dạng YYYY-MM',
  })
  .refine(
    (value) => {
      const year = Math.trunc(Number(value.slice(0, 4)));
      return year >= 2020 && year <= 2100;
    },
    {
      message: 'Năm tra cứu phải nằm trong khoảng 2020–2100',
    },
  );

/**
 * Validates the `?modal=<slug>` query parameter supported on `/vi-xu`.
 */
export const WalletModalParamSchema = z.enum({
  checkin: 'checkin',
  ledger: 'ledger',
  luckySpin: 'lucky-spin',
  swipe: 'swipe',
  video: 'video',
  referral: 'referral',
  vouchers: 'vouchers',
  voucherVault: 'voucher-vault',
  withdrawal: 'withdrawal',
});

/**
 * Validates the ledger entry direction filter (`ALL`, `CREDIT`, or `DEBIT`).
 */
export const WalletLedgerTypeFilterSchema = z.enum({
  ALL: 'ALL',
  CREDIT: 'CREDIT',
  DEBIT: 'DEBIT',
});

/**
 * Validates the ledger sort query parameter accepted by `GET /wallet/ledger`.
 */
export const WalletLedgerSortSchema = z.enum({
  createdAtDesc: 'createdAt:desc',
  createdAtAsc: 'createdAt:asc',
  amountDesc: 'amount:desc',
  amountAsc: 'amount:asc',
  idDesc: 'id:desc',
  idAsc: 'id:asc',
});

/**
 * Validates combined ledger filter inputs before dispatching an API request.
 */
export const WalletLedgerFilterValidation = z.object({
  type: WalletLedgerTypeFilterSchema,
  month: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || WalletMonthSchema.safeParse(value).success, {
      message: 'Tháng tra cứu phải để trống hoặc theo định dạng YYYY-MM',
    }),
  sort: WalletLedgerSortSchema,
});

/**
 * Checks whether an optional string is a valid `YYYY-MM` wallet month filter.
 *
 * @param month - Candidate month string to validate.
 * @returns `true` when `month` conforms to `WalletMonthSchema`.
 */
export const isValidWalletMonth = (month: string | null | undefined): month is string => {
  if (typeof month !== 'string') {
    return false;
  }

  return WalletMonthSchema.safeParse(month).success;
};

/**
 * Narrows a raw URL search parameter into a valid `WalletModalType` or `null`.
 *
 * @param raw - Raw `?modal=` query parameter value from `useSearchParams`.
 * @returns Parsed modal slug when valid, otherwise `null`.
 */
export const parseWalletModalParam = (
  raw: string | null | undefined,
): z.infer<typeof WalletModalParamSchema> | null => {
  if (typeof raw !== 'string') {
    return null;
  }

  const parsed = WalletModalParamSchema.safeParse(raw.trim());
  return parsed.success ? parsed.data : null;
};

/**
 * Resolves the current `YYYY-MM` month string in the `Asia/Ho_Chi_Minh` timezone.
 *
 * @param referenceDate - Optional reference `Date` instance (defaults to current time).
 * @returns Current month formatted as `YYYY-MM`.
 */
export const getCurrentHoChiMinhMonth = (referenceDate: Date = new Date()): string => {
  const parts = hoChiMinhMonthFormatter.formatToParts(referenceDate);
  let year = '2026';
  let month = '01';

  for (const part of parts) {
    if (part.type === 'year') {
      year = part.value;
    } else if (part.type === 'month') {
      month = part.value;
    }
  }

  return `${year}-${month}`;
};

/**
 * Shifts a valid `YYYY-MM` string forward or backward by `deltaMonths`, clamping to `[2020-01, 2100-12]`.
 *
 * @param month - Base month string in `YYYY-MM` format.
 * @param deltaMonths - Signed integer number of months to add or subtract.
 * @returns Shifted `YYYY-MM` string, or the current Ho Chi Minh month if `month` is invalid.
 */
export const shiftWalletMonth = (month: string, deltaMonths: number): string => {
  if (!isValidWalletMonth(month)) {
    return getCurrentHoChiMinhMonth();
  }

  const trimmed = month.trim();
  const year = Math.trunc(Number(trimmed.slice(0, 4)));
  const monthIndex = Math.trunc(Number(trimmed.slice(5, 7))) - 1;
  const totalMonths = year * 12 + monthIndex + Math.trunc(deltaMonths);

  const minTotalMonths = 2020 * 12;
  const maxTotalMonths = 2100 * 12 + 11;
  const clampedTotal = Math.min(Math.max(totalMonths, minTotalMonths), maxTotalMonths);

  const nextYear = Math.floor(clampedTotal / 12);
  const nextMonth = (clampedTotal % 12) + 1;

  return `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}`;
};
