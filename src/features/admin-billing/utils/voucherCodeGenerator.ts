/**
 * Unambiguous 32-character uppercase alphanumeric alphabet (omitting `0`, `O`, `1`, `I`)
 * used when auto-generating voucher promo codes.
 */
const VOUCHER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Maximum number of codes allowed per single import / auto-generation batch.
 */
export const MAX_VOUCHER_AUTO_GENERATE_BATCH = 500;

/**
 * Normalizes a voucher `codePrefix` into a safe uppercase prefix (`2..24` chars)
 * suitable for `<PREFIX>-XXXX-XXXX` rule generation.
 *
 * @param rawPrefix - Raw campaign prefix input.
 * @returns Sanitized uppercase prefix (fallback `'GMV'`).
 */
export const sanitizeVoucherCodePrefix = (rawPrefix: string): string => {
  const cleaned = rawPrefix
    .trim()
    .toUpperCase()
    .replaceAll(/[^A-Z0-9_-]/gu, '')
    .replaceAll(/^[-_]+|[-_]+$/gu, '')
    .slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'GMV';
};

/**
 * Formats a human-readable preview of the auto-generation rule for a voucher prefix.
 *
 * @param rawPrefix - Raw campaign prefix.
 * @returns Rule pattern preview such as `'GMV-XXXX-XXXX'`.
 */
export const formatVoucherAutoGenRule = (rawPrefix: string): string =>
  `${sanitizeVoucherCodePrefix(rawPrefix)}-XXXX-XXXX`;

/**
 * Generates 8 random characters split into two 4-character groups using Web Crypto.
 *
 * @returns Random suffix formatted as `'XXXX-XXXX'`.
 */
const createRandomCodeGroups = (): string => {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i += 1) {
    part1 += VOUCHER_CODE_ALPHABET[(bytes[i] ?? 0) % 32];
    part2 += VOUCHER_CODE_ALPHABET[(bytes[i + 4] ?? 0) % 32];
  }
  return `${part1}-${part2}`;
};

/**
 * Generates `count` unique, uppercase voucher promo codes following `<CODE_PREFIX>-XXXX-XXXX`,
 * avoiding duplicates within the batch and against `existingCodes`.
 *
 * @param options - Prefix, requested quantity (`1..500`), and optional existing staged codes.
 * @returns Array of newly generated unique promo codes.
 */
export const generateFormattedVoucherCodes = (options: {
  codePrefix: string;
  count: number;
  existingCodes?: readonly string[];
}): string[] => {
  const boundedCount = Math.min(
    MAX_VOUCHER_AUTO_GENERATE_BATCH,
    Math.max(0, Math.trunc(options.count)),
  );
  if (boundedCount === 0) {
    return [];
  }

  const safePrefix = sanitizeVoucherCodePrefix(options.codePrefix);
  const seenUpper = new Set<string>();
  if (options.existingCodes) {
    for (const existing of options.existingCodes) {
      const normalized = existing.trim().toUpperCase();
      if (normalized.length > 0) {
        seenUpper.add(normalized);
      }
    }
  }

  const results: string[] = [];
  const maxAttempts = boundedCount * 20 + 50;
  let attempts = 0;

  while (results.length < boundedCount && attempts < maxAttempts) {
    attempts += 1;
    const candidate = `${safePrefix}-${createRandomCodeGroups()}`;
    if (!seenUpper.has(candidate)) {
      seenUpper.add(candidate);
      results.push(candidate);
    }
  }

  return results;
};
