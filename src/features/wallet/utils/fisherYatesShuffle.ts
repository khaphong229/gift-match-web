/**
 * Pure Fisher-Yates shuffle and deduplication utilities for the Gift Swipe modal session deck.
 */

import type { SwipeCatalogProduct } from '@/features/wallet/types/earnMedia.types';

/**
 * Returns a new uniformly shuffled copy of `items` using the modern Fisher-Yates (Durstenfeld)
 * algorithm without mutating the input array.
 *
 * @param items - Input array to shuffle.
 * @param random - Optional uniform random generator returning values in `[0, 1)`.
 * @returns New array containing a random permutation of `items`.
 */
export const fisherYatesShuffle = <T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] => {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const rawRandom = random();
    const clampedRandom = Number.isFinite(rawRandom)
      ? Math.min(Math.max(rawRandom, 0), 1 - Number.EPSILON)
      : 0;
    const j = Math.floor(clampedRandom * (i + 1));

    if (i !== j) {
      const current = result[i];
      const target = result[j];
      if (current !== undefined && target !== undefined) {
        result[i] = target;
        result[j] = current;
      }
    }
  }

  return result;
};

/**
 * Deduplicates swipe catalog products by `productId`, preserving the first occurrence of each item.
 *
 * @param items - Candidate swipe catalog products.
 * @returns Array with unique `productId` entries.
 */
export const dedupeSwipeProducts = (
  items: readonly SwipeCatalogProduct[],
): SwipeCatalogProduct[] => {
  const seenIds = new Set<number>();
  const unique: SwipeCatalogProduct[] = [];

  for (const product of items) {
    if (!seenIds.has(product.productId)) {
      seenIds.add(product.productId);
      unique.push(product);
    }
  }

  return unique;
};
