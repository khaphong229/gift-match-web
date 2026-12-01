import { describe, expect, it } from 'vitest';
import type { SwipeCatalogProduct } from '@/features/wallet/types/earnMedia.types';
import { dedupeSwipeProducts, fisherYatesShuffle } from './fisherYatesShuffle';

const buildProduct = (productId: number): SwipeCatalogProduct => ({
  productId,
  title: `Gift ${productId}`,
  price: productId * 100_000,
});

describe('fisherYatesShuffle utilities', () => {
  describe(fisherYatesShuffle, () => {
    it('returns a new array with the exact same elements without mutating input', () => {
      const source = [1, 2, 3, 4, 5];
      const snapshot = [...source];
      const sequence = [0.2, 0.8, 0.1, 0.5];
      let cursor = 0;

      const shuffled = fisherYatesShuffle(source, () => {
        const value = sequence[cursor] ?? 0;
        cursor += 1;
        return value;
      });

      expect(source).toStrictEqual(snapshot);
      expect(shuffled).not.toBe(source);
      expect(shuffled).toHaveLength(source.length);
      expect(shuffled.toSorted((a, b) => a - b)).toStrictEqual(source);
    });

    it('applies modern Fisher-Yates backward swaps deterministically for a given RNG sequence', () => {
      const source = ['A', 'B', 'C', 'D'];
      // i = 3: floor(0.0 * 4) = 0 -> swap(3, 0) => ['D', 'B', 'C', 'A']
      // i = 2: floor(0.0 * 3) = 0 -> swap(2, 0) => ['C', 'B', 'D', 'A']
      // i = 1: floor(0.0 * 2) = 0 -> swap(1, 0) => ['B', 'C', 'D', 'A']
      const rotated = fisherYatesShuffle(source, () => 0);
      expect(rotated).toStrictEqual(['B', 'C', 'D', 'A']);

      // i = 3: floor(0.99 * 4) = 3, i = 2: 2, i = 1: 1 -> identity permutation
      const identity = fisherYatesShuffle(source, () => 0.99);
      expect(identity).toStrictEqual(['A', 'B', 'C', 'D']);
    });

    it('clamps empty, single-item, and boundary random values safely', () => {
      expect(fisherYatesShuffle([])).toStrictEqual([]);
      expect(fisherYatesShuffle([42])).toStrictEqual([42]);
      expect(fisherYatesShuffle([1, 2, 3], () => 1)).toStrictEqual([1, 2, 3]);
      expect(fisherYatesShuffle([1, 2, 3], () => Number.NaN)).toStrictEqual([2, 3, 1]);
    });
  });

  describe(dedupeSwipeProducts, () => {
    it('removes duplicate product IDs while keeping the first occurrence', () => {
      const items: SwipeCatalogProduct[] = [
        buildProduct(10),
        buildProduct(20),
        { ...buildProduct(10), title: 'Duplicate 10' },
        buildProduct(30),
        buildProduct(20),
      ];

      const deduped = dedupeSwipeProducts(items);

      expect(deduped.map((item) => item.productId)).toStrictEqual([10, 20, 30]);
      expect(deduped[0]?.title).toBe('Gift 10');
    });
  });
});
