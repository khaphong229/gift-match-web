import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogProductItem } from '@/features/catalog/types';

type BaseWishlistCardItem = {
  productId: number;
  thumbnailUrl: string | null;
  affiliateUrl: string | null;
  merchantSource: string | null;
};

/**
 * Làm giàu danh sách món quà trong wishlist bằng dữ liệu thật từ `catalog-service` (SVC-2):
 * giá gốc niêm yết, điểm đánh giá sao và câu trích dẫn ý nghĩa món quà.
 * Không ném lỗi nếu catalog tạm gián đoạn — tự giữ nguyên dữ liệu gốc từ `user-service`.
 *
 * @param items - Danh sách món quà thô từ `SVC-1`.
 * @returns Danh sách món quà đã bổ sung `originalPrice`, `rating` và `meaningQuote`.
 */
export const enrichWishlistItemsWithCatalog = async <T extends BaseWishlistCardItem>(
  items: readonly T[],
): Promise<
  (T & {
    originalPrice?: number | null;
    rating?: number | null;
    meaningQuote?: string | null;
  })[]
> => {
  if (items.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(items.map((item) => item.productId))];
  const settled = await Promise.allSettled(
    uniqueIds.map(async (productId) => {
      const product = await catalogApi.getProductById(productId);
      return [productId, product] as const;
    }),
  );

  const catalogById = new Map<number, CatalogProductItem>();
  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      const [productId, product] = outcome.value;
      catalogById.set(productId, product);
    }
  }

  return items.map((item) => {
    const live = catalogById.get(item.productId);
    const trimmedMeaning = live?.customMeaningText?.trim();
    const validRating = typeof live?.rating === 'number' && live.rating > 0 ? live.rating : null;

    return {
      ...item,
      thumbnailUrl: item.thumbnailUrl ?? live?.thumbnailUrl ?? null,
      affiliateUrl: item.affiliateUrl ?? live?.affiliateUrl ?? null,
      merchantSource: item.merchantSource ?? live?.merchantSource ?? null,
      originalPrice: live?.originalPrice ?? null,
      rating: validRating,
      meaningQuote: trimmedMeaning && trimmedMeaning.length > 0 ? trimmedMeaning : null,
    };
  });
};
