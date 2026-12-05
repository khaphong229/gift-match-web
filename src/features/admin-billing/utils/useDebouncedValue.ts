'use client';

import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of `value` that updates after `delayMs` of inactivity.
 *
 * @param value - Source controlled value.
 * @param delayMs - Debounce delay in milliseconds (defaults to `300`).
 * @returns Debounced value synchronized after inactivity.
 */
export const useDebouncedValue = <T>(value: T, delayMs = 300): T => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [delayMs, value]);

  return debounced;
};
