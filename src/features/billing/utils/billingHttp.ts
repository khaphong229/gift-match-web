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
