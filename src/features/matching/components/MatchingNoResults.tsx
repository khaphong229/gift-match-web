/**
 * Component MatchingNoResults: Màn hình khi bộ lọc không có kết quả phù hợp.
 *
 * Khớp Design System Warm Cream + Charcoal + Coral:
 * - Hiển thị đúng tiêu chí & bộ lọc thực tế người dùng đang chọn (không hardcode giả)
 * - Linh vật GiGi buồn (gigi-empty.svg) trong Card dùng chung
 * - Các nút hành động nới lỏng điều kiện nhanh bằng Button dùng chung
 * - Fallback gợi ý phổ biến theo dịp & thông điệp ý nghĩa, bấm mở chi tiết hoặc lưu wishlist
 */

'use client';

import Image from 'next/image';
import { ArrowLeftIcon, CloseIcon } from '@/components/icons';
import { Button, Card, ProductCard } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { defaultMockProducts, matchingApi } from '../services/matchingApi';
import {
  resetFilter,
  setActiveStep,
  setFilter,
  setSelectedProduct,
  toggleWishlistProduct,
} from '../slices/matchingSlice';
import { MatchingProductDetailModal } from './MatchingProductDetailModal';

const RELATIONSHIP_LABEL_MAP: Record<string, string> = {
  mother: 'Mẹ',
  father: 'Bố',
  parent: 'Bố mẹ',
  lover: 'Người yêu',
  friend: 'Bạn bè',
  colleague: 'Đồng nghiệp',
  boss: 'Sếp',
  partner: 'Đối tác',
  child: 'Bé yêu',
  other: 'Người thân',
};

const formatBudgetPill = (min: number, max: number): string | null => {
  if (min <= 0 && max >= 5_000_000) {
    return null;
  }
  if (min <= 0) {
    return `Dưới ${(max / 1000).toFixed(0)}K`;
  }
  return `${(min / 1000).toFixed(0)}K – ${(max / 1000).toFixed(0)}K`;
};

export const MatchingNoResults = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const filter = useAppSelector((state) => state.matching.filter);
  const products = useAppSelector((state) => state.matching.products);
  const selectedProduct = useAppSelector((state) => state.matching.selectedProduct);
  const sessionId = useAppSelector((state) => state.matching.sessionId);

  const fallbackProducts = (products.length > 0 ? products : defaultMockProducts).slice(0, 4);

  const activeFilterPills = [
    criteria.recipientName || (RELATIONSHIP_LABEL_MAP[criteria.relationship] ?? null),
    criteria.occasion || null,
    formatBudgetPill(filter.budgetMin, filter.budgetMax) ??
      (criteria.budgetMax > 0 ? formatBudgetPill(criteria.budgetMin, criteria.budgetMax) : null),
    filter.minScore > 0 ? `Từ ${filter.minScore} điểm` : null,
    ...criteria.meanings.slice(0, 2),
    ...filter.merchants,
    ...filter.delivery,
  ].filter((item): item is string => Boolean(item));

  const handleRelaxBudget = () => {
    dispatch(setFilter({ budgetMin: 0, budgetMax: 5_000_000 }));
    dispatch(setActiveStep('results'));
  };

  const handleRelaxDelivery = () => {
    dispatch(setFilter({ delivery: [], merchants: [] }));
    dispatch(setActiveStep('results'));
  };

  const handleResetAll = () => {
    dispatch(resetFilter());
    dispatch(setActiveStep('results'));
  };

  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    const target = fallbackProducts.find((p) => p.id === productId);
    dispatch(toggleWishlistProduct(productId));
    void matchingApi.toggleWishlist(productId, !currentWishlisted, {
      productName: target?.title,
      price: target?.price,
      sessionId: sessionId ?? undefined,
      recipientId: criteria.recipientId ?? 1,
      matchScore: target?.matchScore,
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      {/* Nút quay lại sửa câu trả lời */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ArrowLeftIcon size={15} strokeWidth={2.4} />}
          onClick={() => dispatch(setActiveStep('wizard'))}
        >
          Sửa câu trả lời
        </Button>
      </div>

      {/* Dải tiêu chí / bộ lọc hiện tại (calm blush pills) */}
      {activeFilterPills.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeFilterPills.map((pill) => (
            <span
              key={pill}
              className="rounded-full bg-gm-primary-soft px-3.5 py-1.5 text-xs font-bold text-gm-primary-ink"
            >
              {pill}
            </span>
          ))}
        </div>
      )}

      {/* Empty State Box với GiGi buồn */}
      <Card padding="lg" radius="lg" className="flex flex-col items-center gap-4 text-center">
        <div className="relative h-28 w-28 sm:h-36 sm:w-36">
          <Image
            src="/assets/gigi-empty.svg"
            alt="GiGi chưa tìm thấy món khớp hết bộ lọc"
            width={140}
            height={140}
            className="h-full w-full object-contain"
          />
        </div>

        <h2 className="text-2xl font-extrabold text-gm-ink sm:text-3xl">
          Chưa có món nào khớp hết bộ lọc
        </h2>

        <p className="max-w-xl text-sm leading-relaxed font-medium text-gm-ink-muted">
          Tổ hợp điều kiện hiện tại đang hơi khắt khe khiến GiGi chưa lọc ra đúng món quà phù hợp
          nhất. Bạn hãy thử nới nhẹ một tiêu chí bên dưới nhé:
        </p>

        {/* Các nút nới lỏng điều kiện nhanh */}
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Button variant="primary" size="md" onClick={handleRelaxBudget}>
            Nới rộng khoảng ngân sách
          </Button>
          <Button variant="secondary" size="md" onClick={handleRelaxDelivery}>
            Bỏ điều kiện giao hàng &amp; sàn
          </Button>
          <Button
            variant="ghost"
            size="md"
            leftIcon={<CloseIcon size={16} />}
            onClick={handleResetAll}
          >
            Xoá tất cả bộ lọc
          </Button>
        </div>
      </Card>

      {/* Section: Fallback theo độ phổ biến, dịp tặng & thông điệp ý nghĩa */}
      <section className="mt-2 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-bold text-gm-ink">Gợi ý phổ biến &amp; gần đúng nhất</h3>
          <p className="text-xs text-gm-ink-muted">
            GiGi gợi ý thêm các món quà được yêu thích nhất theo {criteria.occasion || 'dịp tặng'}{' '}
            và thông điệp {criteria.meanings[0] ? `“${criteria.meanings[0]}”` : 'ý nghĩa'} dù hồ sơ
            còn ít dữ liệu.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {fallbackProducts.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              title={product.title}
              price={product.price}
              originalPrice={product.originalPrice}
              discountPercent={product.discountPercent}
              matchScore={product.matchScore}
              meaningQuote={product.meaningQuote}
              merchantName={product.merchantName}
              deliveryBadge={product.deliveryBadge}
              badgeLabel={product.badgeLabel}
              bgIndex={product.bgIndex}
              imageUrl={product.imageUrl}
              isWishlisted={product.isWishlisted}
              onSelect={() => {
                dispatch(setSelectedProduct(product));
              }}
              onToggleWishlist={() => {
                handleToggleWishlist(product.id, product.isWishlisted);
              }}
            />
          ))}
        </div>
      </section>

      <MatchingProductDetailModal
        product={selectedProduct}
        onClose={() => dispatch(setSelectedProduct(null))}
        onToggleWishlist={handleToggleWishlist}
      />
    </div>
  );
};
