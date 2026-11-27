import { MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT } from '@/validations/AdminBillingValidation';

/**
 * Splits 100% evenly across active rows (2 decimals, remainder on the last active row).
 *
 * @param rows - Current slot rows with string percentages.
 * @returns Rows with updated `probabilityPct`.
 */
export const splitWheelPctEvenly = <T extends { isActive: boolean; probabilityPct: string }>(
  rows: T[],
): T[] => {
  const activeCount = rows.filter((row) => row.isActive).length;
  if (activeCount === 0) {
    return rows;
  }
  const totalCents = MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT * 100;
  const baseCents = Math.floor(totalCents / activeCount);
  const remainder = totalCents - baseCents * activeCount;
  let seen = 0;
  return rows.map((row) => {
    if (!row.isActive) {
      return row;
    }
    seen += 1;
    const cents = seen === activeCount ? baseCents + remainder : baseCents;
    return { ...row, probabilityPct: String(cents / 100) };
  });
};
