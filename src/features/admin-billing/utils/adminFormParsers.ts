/**
 * Pure form-input parsing helpers for Admin Billing & Gift Coin (`M09` & `M10`),
 * avoiding `Number.parseInt` / `Number.parseFloat` in favor of `Number(...)` coercion
 * and normalizing blank strings to `null` or `undefined`.
 */

/**
 * Parses a form text input into a truncated integer, falling back when blank or non-finite.
 *
 * @param raw - Raw string value from a form `<input>`.
 * @param fallback - Fallback integer when `raw` is empty or `NaN`.
 * @returns Truncated integer value.
 */
export const parseFormInt = (raw: string, fallback = 0): number => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return fallback;
  }
  const coerced = Number(trimmed);
  return Number.isFinite(coerced) ? Math.trunc(coerced) : fallback;
};

/**
 * Parses a form text input into a floating-point number, falling back when blank or non-finite.
 *
 * @param raw - Raw string value from a form `<input>`.
 * @param fallback - Fallback number when `raw` is empty or `NaN`.
 * @returns Finite floating-point value.
 */
export const parseFormFloat = (raw: string, fallback = 0): number => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return fallback;
  }
  const coerced = Number(trimmed);
  return Number.isFinite(coerced) ? coerced : fallback;
};

/**
 * Parses an optional integer field where empty input maps to `undefined`.
 *
 * @param raw - Raw string value from an optional numeric `<input>`.
 * @returns Truncated integer when valid, or `undefined` when blank/non-finite.
 */
export const parseOptionalFormInt = (raw: string): number | undefined => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const coerced = Number(trimmed);
  return Number.isFinite(coerced) ? Math.trunc(coerced) : undefined;
};

/**
 * Parses an optional nullable integer field where empty input maps to `null`.
 *
 * @param raw - Raw string value from a nullable numeric `<input>`.
 * @returns Truncated integer when valid, or `null` when blank/non-finite.
 */
export const parseNullableFormInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const coerced = Number(trimmed);
  return Number.isFinite(coerced) ? Math.trunc(coerced) : null;
};

/**
 * Trims an optional string and returns `null` when empty.
 *
 * @param raw - Optional string value.
 * @returns Trimmed non-empty string or `null`.
 */
export const trimToNull = (raw: string | null | undefined): string | null => {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
};

/**
 * Trims an optional string and returns `undefined` when empty.
 *
 * @param raw - Optional string value.
 * @returns Trimmed non-empty string or `undefined`.
 */
export const trimToUndefined = (raw: string | null | undefined): string | undefined => {
  if (typeof raw !== 'string') {
    return undefined;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};
