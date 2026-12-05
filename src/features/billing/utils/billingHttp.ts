import type {
  CheckoutOrderDetailResponseDto,
  CheckoutOrderStatus,
  PaymentStatusResponseDto,
  SubscriptionPlanDto,
  VerifiedPaymentSummary,
} from '@/features/billing/types';
import { ApiError } from '@/libs/AxiosClient';

/**
 * Normalized Billing API error details shared across Billing and Wallet features.
 *
 * @public
 */
export type BillingApiErrorInfo = {
  status: number;
  errorCode: string;
  message: string;
  requestId?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const viDateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Extracts normalized status, error code, message, and request ID from Billing API failures.
 *
 * @param error - Unknown error caught from an HTTP call or thunk.
 * @param fallbackMessage - User-facing fallback message when no specific message is present.
 * @returns Structured billing error payload ready for UI banners or Redux state.
 */
export const extractBillingError = (
  error: unknown,
  fallbackMessage: string,
): BillingApiErrorInfo => {
  if (error instanceof ApiError) {
    let errorCode =
      typeof error.code === 'string' && error.code.trim().length > 0
        ? error.code.trim()
        : 'UNKNOWN_ERROR';
    let message = error.message.trim().length > 0 ? error.message.trim() : fallbackMessage;
    let requestId: string | undefined;

    if (isRecord(error.details)) {
      const detailErrorCode = error.details.errorCode;
      const detailCode = error.details.code;
      const detailMessage = error.details.message;
      const detailRequestId = error.details.requestId;

      if (typeof detailErrorCode === 'string' && detailErrorCode.trim().length > 0) {
        errorCode = detailErrorCode.trim();
      } else if (typeof detailCode === 'string' && detailCode.trim().length > 0) {
        errorCode = detailCode.trim();
      }

      if (typeof detailMessage === 'string' && detailMessage.trim().length > 0) {
        message = detailMessage.trim();
      }

      if (typeof detailRequestId === 'string' && detailRequestId.trim().length > 0) {
        requestId = detailRequestId.trim();
      }
    }

    if (requestId) {
      return {
        status: error.status,
        errorCode,
        message,
        requestId,
      };
    }

    return {
      status: error.status,
      errorCode,
      message,
    };
  }

  if (error instanceof Error) {
    const message = error.message.trim().length > 0 ? error.message.trim() : fallbackMessage;
    return {
      status: 500,
      errorCode: 'UNKNOWN_ERROR',
      message,
    };
  }

  return {
    status: 500,
    errorCode: 'UNKNOWN_ERROR',
    message: fallbackMessage,
  };
};

/**
 * Generates a unique idempotency key for mutating Billing and Wallet requests.
 *
 * @public
 * @param prefix - Optional namespace prefix prepended before the random UUID.
 * @returns Unique idempotency key string.
 */
export const createIdempotencyKey = (prefix?: string): string => {
  const uuid = crypto.randomUUID();
  const cleanPrefix = prefix?.trim();

  return cleanPrefix ? `${cleanPrefix}-${uuid}` : uuid;
};

/**
 * Builds an Axios-compatible header config containing an Idempotency-Key.
 *
 * @public
 * @param idempotencyKey - Optional pre-generated idempotency key; generates a new UUID when omitted.
 * @returns Request configuration object with the Idempotency-Key header.
 */
export const buildIdempotentConfig = (
  idempotencyKey?: string,
): { headers: { 'Idempotency-Key': string } } => {
  const cleanKey = idempotencyKey?.trim();
  const key = cleanKey && cleanKey.length > 0 ? cleanKey : createIdempotencyKey();

  return {
    headers: {
      'Idempotency-Key': key,
    },
  };
};

/**
 * Formats a numeric Gift Coin amount using Vietnamese dot thousand separators.
 *
 * @public
 * @param amount - Raw coin quantity (positive, zero, or negative).
 * @returns Formatted coin string without currency suffix.
 */
export const formatCoinAmount = (amount: number): string => {
  if (!Number.isFinite(amount)) {
    return '0';
  }

  const rounded = Math.round(amount);
  if (rounded === 0) {
    return '0';
  }

  const sign = rounded < 0 ? '-' : '';
  const absFormatted = Math.abs(rounded)
    .toString()
    .replaceAll(/\B(?=(\d{3})+(?!\d))/gu, '.');

  return `${sign}${absFormatted}`;
};

/**
 * Formats an ISO-8601 timestamp into Vietnamese date-time display (`HH:mm dd/MM/yyyy`).
 *
 * @public
 * @param iso - ISO timestamp string or nullable value from the API.
 * @returns Formatted Vietnam-timezone string, or em-dash when empty or invalid.
 */
export const formatDateTimeVi = (iso: string | null | undefined): string => {
  if (!iso || iso.trim().length === 0) {
    return '—';
  }

  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }

  const parts = viDateTimeFormatter.formatToParts(parsed);
  const partMap: Record<string, string> = {};

  for (const part of parts) {
    partMap[part.type] = part.value;
  }

  const hour = partMap.hour ?? '00';
  const minute = partMap.minute ?? '00';
  const day = partMap.day ?? '01';
  const month = partMap.month ?? '01';
  const year = partMap.year ?? '1970';

  return `${hour}:${minute} ${day}/${month}/${year}`;
};

/**
 * Calculates remaining seconds until an ISO expiration timestamp.
 *
 * @public
 * @param expiresAt - Target ISO-8601 expiration timestamp string.
 * @param nowMs - Optional reference epoch milliseconds (defaults to `Date.now()`).
 * @returns Non-negative remaining seconds, or `null` when `expiresAt` is missing or invalid.
 */
export const calculateRemainingSeconds = (
  expiresAt: string | null | undefined,
  nowMs: number = Date.now(),
): number | null => {
  if (!expiresAt || expiresAt.trim().length === 0) {
    return null;
  }

  const targetMs = new Date(expiresAt).getTime();
  if (Number.isNaN(targetMs)) {
    return null;
  }

  const diffSeconds = Math.floor((targetMs - nowMs) / 1000);
  return Math.max(diffSeconds, 0);
};

/**
 * Formats remaining countdown seconds as `mm:ss`.
 *
 * @public
 * @param totalSeconds - Remaining seconds to display.
 * @returns Zero-padded `mm:ss` countdown string.
 */
export const formatCountdownMmSs = (totalSeconds: number): string => {
  const safeSeconds =
    Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

/**
 * Default Vietnamese VAT rate (10%) applied to subscription checkout pricing.
 *
 * @public
 */
export const DEFAULT_SUBSCRIPTION_VAT_RATE = 0.1;

/**
 * Normalized subscription checkout pricing breakdown including default 10% VAT.
 *
 * @public
 */
export type SubscriptionVatPricing = {
  originalAmount: number;
  discountAmount: number;
  subtotalAmount: number;
  vatRate: number;
  vatPercent: number;
  vatAmount: number;
  finalAmount: number;
  originalTotalWithVat: number;
};

/**
 * Calculates subscription checkout pricing with default 10% VAT applied to the post-discount subtotal.
 *
 * @public
 * @param options - Plan base price, optional discount amount, and optional VAT rate (`0..1`, default `0.1`).
 * @returns Breakdown with `subtotalAmount`, `vatRate`, `vatPercent`, `vatAmount`, `finalAmount`, and `originalTotalWithVat`.
 */
export const calculateSubscriptionVatPricing = (options: {
  originalAmount: number;
  discountAmount?: number;
  vatRate?: number;
}): SubscriptionVatPricing => {
  const originalAmount = Math.max(0, Math.round(options.originalAmount));
  const discountAmount = Math.min(
    originalAmount,
    Math.max(0, Math.round(options.discountAmount ?? 0)),
  );
  const subtotalAmount = Math.max(0, originalAmount - discountAmount);
  const vatRate =
    typeof options.vatRate === 'number' &&
    Number.isFinite(options.vatRate) &&
    options.vatRate >= 0 &&
    options.vatRate <= 1
      ? options.vatRate
      : DEFAULT_SUBSCRIPTION_VAT_RATE;
  const vatAmount = Math.round(subtotalAmount * vatRate);
  const finalAmount = subtotalAmount + vatAmount;
  const originalTotalWithVat = originalAmount + Math.round(originalAmount * vatRate);

  return {
    originalAmount,
    discountAmount,
    subtotalAmount,
    vatRate,
    vatPercent: Math.round(vatRate * 100),
    vatAmount,
    finalAmount,
    originalTotalWithVat,
  };
};

/**
 * Checks whether a checkout order status has reached a terminal state where polling should stop.
 *
 * @public
 * @param status - Current backend checkout order status.
 * @returns `true` when the order is failed, expired, or cancelled.
 */
export const isTerminalFailureStatus = (status: CheckoutOrderStatus | undefined): boolean =>
  status === 'FAILED' || status === 'EXPIRED' || status === 'CANCELLED';

/**
 * Resolves a non-empty plan display name from a verified payment status payload.
 *
 * @param payment - Verified payment status response DTO.
 * @param fallbackPlan - Optional catalog plan fallback.
 * @returns Human-readable plan name string.
 */
const resolvePaymentPlanName = (
  payment: PaymentStatusResponseDto,
  fallbackPlan?: SubscriptionPlanDto,
): string => {
  if (payment.planName.trim().length > 0) {
    return payment.planName;
  }
  if (payment.planSnapshot && payment.planSnapshot.planName.trim().length > 0) {
    return payment.planSnapshot.planName;
  }
  if (fallbackPlan && fallbackPlan.name.trim().length > 0) {
    return fallbackPlan.name;
  }
  return payment.planCode;
};

/**
 * Maps a reconciled `CheckoutOrderDetailResponseDto` into a `VerifiedPaymentSummary`.
 *
 * @param detail - Reconciled checkout order detail where `isVerifiedPaid` is truthy.
 * @param subscriptionExpiresAt - Optional subscription expiration timestamp.
 * @returns Verified payment summary for `PaymentSuccessModal`.
 */
const mapVerifiedOrderSummary = (
  detail: CheckoutOrderDetailResponseDto,
  subscriptionExpiresAt?: string | null,
): VerifiedPaymentSummary => ({
  orderCode: detail.orderCode,
  planCode: detail.planCode,
  planName: detail.planName.trim().length > 0 ? detail.planName : detail.planSnapshot.planName,
  tier: detail.tier,
  amount: detail.amountPaid > 0 ? detail.amountPaid : detail.amount,
  billingCycleDays: detail.planSnapshot.billingCycleDays,
  isPendingSync: detail.status === 'PAID_PENDING_SYNC' || !detail.subscriptionActivated,
  paidAt: detail.paidAt,
  expiresAt: subscriptionExpiresAt ?? null,
  features: detail.planSnapshot.features,
});

/**
 * Maps a reconciled `PaymentStatusResponseDto` into a `VerifiedPaymentSummary`.
 *
 * @param payment - Reconciled payment status where `isVerifiedPaid` is truthy.
 * @param fallbackPlan - Optional catalog plan fallback when `planSnapshot` is null.
 * @param subscriptionExpiresAt - Optional subscription expiration timestamp.
 * @returns Verified payment summary for `PaymentSuccessModal`.
 */
const mapVerifiedPaymentSummary = (
  payment: PaymentStatusResponseDto,
  fallbackPlan?: SubscriptionPlanDto,
  subscriptionExpiresAt?: string | null,
): VerifiedPaymentSummary => {
  const snapshot = payment.planSnapshot;
  const defaultFeatures = fallbackPlan?.features ?? {
    maxRecipients: 30,
    dailyFreeSpins: 3,
    bonusCoins: 300,
  };

  return {
    orderCode: payment.orderCode,
    planCode: payment.planCode,
    planName: resolvePaymentPlanName(payment, fallbackPlan),
    tier: payment.tier,
    amount: payment.amountPaid > 0 ? payment.amountPaid : payment.amount,
    billingCycleDays: snapshot?.billingCycleDays ?? fallbackPlan?.billingCycleDays ?? 30,
    isPendingSync:
      payment.status === 'PAID_PENDING_SYNC' || payment.tierSyncStatus === 'PENDING_SYNC',
    paidAt: payment.paidAt,
    expiresAt: subscriptionExpiresAt ?? null,
    features: snapshot?.features ?? defaultFeatures,
  };
};

/**
 * Resolves a verified payment summary ONLY when backend reconciliation confirms `isVerifiedPaid === true`.
 * Never grants entitlement from returnUrl query parameters alone.
 *
 * @public
 * @param options - Reconciled order detail, payment status detail, and optional catalog plan fallback.
 * @returns Verified payment summary when `isVerifiedPaid === true`, otherwise `null`.
 */
export const resolveVerifiedPaymentSummary = (options: {
  orderDetail: CheckoutOrderDetailResponseDto | null;
  paymentStatus: PaymentStatusResponseDto | null;
  fallbackPlan?: SubscriptionPlanDto;
  subscriptionExpiresAt?: string | null;
}): VerifiedPaymentSummary | null => {
  if (options.orderDetail?.isVerifiedPaid) {
    return mapVerifiedOrderSummary(options.orderDetail, options.subscriptionExpiresAt);
  }

  if (options.paymentStatus?.isVerifiedPaid) {
    return mapVerifiedPaymentSummary(
      options.paymentStatus,
      options.fallbackPlan,
      options.subscriptionExpiresAt,
    );
  }

  return null;
};
