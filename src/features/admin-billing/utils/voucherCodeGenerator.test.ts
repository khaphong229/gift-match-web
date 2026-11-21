import { describe, expect, it } from 'vitest';
import {
  formatVoucherAutoGenRule,
  generateFormattedVoucherCodes,
  MAX_VOUCHER_AUTO_GENERATE_BATCH,
  sanitizeVoucherCodePrefix,
} from './voucherCodeGenerator';

describe('voucherCodeGenerator', () => {
  it('sanitizes campaign prefixes and formats rule preview', () => {
    expect(sanitizeVoucherCodePrefix('  gmv_2026- ')).toBe('GMV_2026');
    expect(sanitizeVoucherCodePrefix('!')).toBe('GMV');
    expect(formatVoucherAutoGenRule('tet26')).toBe('TET26-XXXX-XXXX');
  });

  it('generates unique uppercase codes matching rule without ambiguous characters', () => {
    const generated = generateFormattedVoucherCodes({
      codePrefix: 'gmv',
      count: 25,
      existingCodes: ['GMV-AAAA-BBBB'],
    });

    expect(generated).toHaveLength(25);
    expect(new Set(generated).size).toBe(25);
    expect(generated.includes('GMV-AAAA-BBBB')).toBeFalsy();
    expect(
      generated.every((code) =>
        /^GMV-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/u.test(
          code,
        ),
      ),
    ).toBeTruthy();
  });

  it('clamps non-positive or oversized counts to safe batch bounds', () => {
    expect(generateFormattedVoucherCodes({ codePrefix: 'GMV', count: 0 })).toStrictEqual([]);
    expect(generateFormattedVoucherCodes({ codePrefix: 'GMV', count: -5 })).toStrictEqual([]);
    expect(
      generateFormattedVoucherCodes({
        codePrefix: 'GMV',
        count: MAX_VOUCHER_AUTO_GENERATE_BATCH + 50,
      }),
    ).toHaveLength(MAX_VOUCHER_AUTO_GENERATE_BATCH);
  });
});
