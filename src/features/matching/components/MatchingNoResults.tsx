/**
 * Component MatchingNoResults: Màn hình khi bộ lọc không có kết quả phù hợp.
 *
 * Khớp 100% đặc tả giao diện và trải nghiệm từ V1-Match-NoResults.html:
 * - Linh vật GiGi buồn (gigi-empty.svg)
 * - Thông báo lý do điều kiện lọc quá ngặt
 * - Các nút hành động nới lỏng điều kiện nhanh
 * - Mục gợi ý "Gần đúng nhất (lệch 1 điều kiện)"
 */

'use client';

import Image from 'next/image';
import { ArrowLeftIcon, CloseIcon } from '@/components/icons';
import { ProductCard } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { defaultMockProducts, matchingApi } from '../services/matchingApi';
import {
  resetFilter,
  setActiveStep,
  setFilter,
  toggleWishlistProduct,
} from '../slices/matchingSlice';

export const MatchingNoResults = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);

  // Lấy các sản phẩm gần đúng nhất để hiển thị bên dưới
  const fallbackProducts = defaultMockProducts.slice(0, 4);

  const handleRelaxBudget = () => {
    dispatch(setFilter({ budgetMin: 100_000, budgetMax: 500_000 }));
    dispatch(setActiveStep('results'));
  };

  const handleRelaxDelivery = () => {
    dispatch(setFilter({ delivery: [] }));
    dispatch(setActiveStep('results'));
  };

  const handleResetAll = () => {
    dispatch(resetFilter());
    dispatch(setActiveStep('results'));
  };

  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    dispatch(toggleWishlistProduct(productId));
    void matchingApi.toggleWishlist(productId, !currentWishlisted);
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      {/* Nút quay lại sửa câu trả lời */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => dispatch(setActiveStep('wizard'))}
          className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-[#23272D] hover:underline"
        >
          <ArrowLeftIcon size={16} strokeWidth={2.4} />
          <span>Sửa câu trả lời</span>
        </button>
      </div>

      {/* Dải nút bộ lọc hiện tại */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[#23272D] px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          {criteria.relationship === 'boss' ? 'Sếp' : 'Đối tác'}
        </span>
        <span className="rounded-full bg-[#23272D] px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          {criteria.occasion}
        </span>
        <span className="rounded-full bg-[#23272D] px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          Dưới 100K
        </span>
        <span className="rounded-full bg-[#23272D] px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          Biết ơn
        </span>
        <span className="rounded-full bg-[#23272D] px-4 py-1.5 text-xs font-bold text-white shadow-xs">
          Giao trong 2h
        </span>
      </div>

      {/* Empty State Box với GiGi buồn */}
      <div className="flex flex-col items-center gap-4 rounded-[32px] border border-[#ECE6DA] bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="relative h-28 w-28 sm:h-36 sm:w-36">
          <Image
            src="/assets/gigi-empty.svg"
            alt="GiGi buồn"
            width={140}
            height={140}
            className="h-full w-full object-contain"
          />
        </div>

        <h2 className="text-2xl font-black text-[#23272D] sm:text-3xl">
          Chưa có món nào khớp hết bộ lọc
        </h2>

        <p className="max-w-xl text-sm leading-relaxed font-medium text-[#7D828A]">
          Ngân sách <b>dưới 100K</b> kết hợp điều kiện <b>giao trong 2h</b> và <b>gốm mỹ nghệ</b>{' '}
          hơi khó tìm cùng một lúc. Bạn hãy thử nới một điều kiện nhé:
        </p>

        {/* Các nút nới lỏng điều kiện nhanh */}
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleRelaxBudget}
            className="cursor-pointer rounded-full bg-[#EF6B5B] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D95D4C]"
          >
            Nâng ngân sách lên 100K–300K (+36 món)
          </button>
          <button
            type="button"
            onClick={handleRelaxDelivery}
            className="cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-5 py-2.5 text-sm font-bold text-[#23272D] shadow-sm hover:bg-[#FCF9F2]"
          >
            Bỏ “Giao trong 2h” (+9 món)
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-5 py-2.5 text-sm font-bold text-[#EF6B5B] hover:bg-[#FDE8E1]"
          >
            <CloseIcon size={16} />
            <span>Xoá tất cả bộ lọc</span>
          </button>
        </div>
      </div>

      {/* Section: Gần đúng nhất (lệch 1 điều kiện) */}
      <section className="mt-4 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-black text-[#23272D]">
            Gần đúng nhất (chỉ lệch 1 điều kiện)
          </h3>
          <p className="text-xs text-[#7D828A]">
            Các sản phẩm này cực kỳ phù hợp với sở thích và thông điệp bạn mong muốn gửi trao.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {fallbackProducts.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              title={product.title}
              href={`/goi-y-qua?item=${product.id}`}
              price={product.price}
              originalPrice={product.originalPrice}
              discountPercent={product.discountPercent}
              matchScore={product.matchScore}
              meaningQuote={product.meaningQuote}
              merchantName={product.merchantName}
              deliveryBadge={product.deliveryBadge}
              badgeLabel={product.badgeLabel}
              bgIndex={product.bgIndex}
              isWishlisted={product.isWishlisted}
              onToggleWishlist={() => {
                handleToggleWishlist(product.id, product.isWishlisted);
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
