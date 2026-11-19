/**
 * Component MatchingFilterDrawer: Drawer bộ lọc nâng cao cho kết quả gợi ý quà tặng.
 *
 * Khớp 100% đặc tả giao diện và trải nghiệm từ V1-Results-Filter.html:
 * - Trượt từ bên phải màn hình với backdrop mờ
 * - Tùy chọn sắp xếp (Hợp nhất, Giá tăng/giảm, Bán chạy, Đánh giá cao)
 * - Tùy chọn ngân sách theo khoảng và preset nhanh
 * - Điểm phù hợp tối thiểu (Từ 7, Từ 8, Từ 9)
 * - Loại quà (Đồ dùng, Ăn uống, Trang trí, Thủ công...)
 * - Ý nghĩa gửi gắm và Sàn TMĐT & Giao hàng
 * - Nút Đặt lại và nút Áp dụng
 */

'use client';

import { CloseIcon } from '@/components/icons';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { resetFilter, setFilter, setFilterOpen } from '../slices/matchingSlice';
import type { MatchingFilter, MerchantPlatform } from '../types';

const sortOptions: { id: MatchingFilter['sortBy']; label: string }[] = [
  { id: 'match', label: 'Hợp nhất' },
  { id: 'price_asc', label: 'Giá thấp → cao' },
  { id: 'price_desc', label: 'Giá cao → thấp' },
  { id: 'bestseller', label: 'Bán chạy' },
  { id: 'rating', label: 'Đánh giá cao' },
];

export const MatchingFilterDrawer = () => {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.matching.isFilterOpen);
  const filter = useAppSelector((state) => state.matching.filter);
  const filteredProducts = useAppSelector((state) => state.matching.filteredProducts);

  if (!isOpen) {
    return null;
  }

  const handleSortChange = (sortBy: MatchingFilter['sortBy']) => {
    dispatch(setFilter({ sortBy }));
  };

  const handleBudgetChange = (min: number, max: number) => {
    dispatch(setFilter({ budgetMin: min, budgetMax: max }));
  };

  const handleMinScoreChange = (score: number) => {
    dispatch(setFilter({ minScore: score }));
  };

  const handleToggleCategory = (category: string) => {
    const nextCategories = filter.categories.includes(category)
      ? filter.categories.filter((c) => c !== category)
      : [...filter.categories, category];
    dispatch(setFilter({ categories: nextCategories }));
  };

  const handleToggleMeaning = (meaning: string) => {
    const nextMeanings = filter.meanings.includes(meaning)
      ? filter.meanings.filter((m) => m !== meaning)
      : [...filter.meanings, meaning];
    dispatch(setFilter({ meanings: nextMeanings }));
  };

  const handleToggleMerchant = (merchant: MerchantPlatform) => {
    const nextMerchants = filter.merchants.includes(merchant)
      ? filter.merchants.filter((m) => m !== merchant)
      : [...filter.merchants, merchant];
    dispatch(setFilter({ merchants: nextMerchants }));
  };

  const handleToggleDelivery = (badge: string) => {
    const nextDelivery = filter.delivery.includes(badge)
      ? filter.delivery.filter((d) => d !== badge)
      : [...filter.delivery, badge];
    dispatch(setFilter({ delivery: nextDelivery }));
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1C1F26]/40 backdrop-blur-xs transition-opacity"
        onClick={() => {
          dispatch(setFilterOpen(false));
        }}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <section
        aria-label="Bộ lọc kết quả quà tặng"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFECE6] px-6 py-5">
          <h2 className="text-xl font-black text-[#1C1F26]">Bộ lọc</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                dispatch(resetFilter());
              }}
              className="cursor-pointer text-xs font-bold text-[#0E7C6B] hover:underline"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={() => {
                dispatch(setFilterOpen(false));
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#F7F5F0] text-[#1C1F26] hover:bg-[#E2DED6]"
              aria-label="Đóng bộ lọc"
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Filters Body */}
        <div className="flex-1 divide-y divide-[#EFECE6] overflow-y-auto px-6 py-4 text-sm">
          {/* 1. Sắp xếp */}
          <div className="space-y-2.5 py-4">
            <b className="text-sm font-bold text-[#1C1F26]">Sắp xếp theo</b>
            <div className="flex flex-wrap gap-2">
              {sortOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    handleSortChange(opt.id);
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                    filter.sortBy === opt.id
                      ? 'bg-[#0E7C6B] text-white shadow-xs'
                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Ngân sách */}
          <div className="space-y-2.5 py-4">
            <b className="text-sm font-bold text-[#1C1F26]">Ngân sách</b>
            <div className="flex flex-wrap gap-2">
              {[
                { min: 0, max: 200_000, label: 'Dưới 200K' },
                { min: 200_000, max: 500_000, label: '200–500K' },
                { min: 500_000, max: 1_000_000, label: '500K–1tr' },
                { min: 1_000_000, max: 5_000_000, label: 'Trên 1tr' },
              ].map((b) => {
                const isSelected = filter.budgetMin === b.min && filter.budgetMax === b.max;
                return (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => {
                      handleBudgetChange(b.min, b.max);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-[#0E7C6B] text-white shadow-xs'
                        : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Điểm phù hợp tối thiểu */}
          <div className="space-y-2.5 py-4">
            <b className="text-sm font-bold text-[#1C1F26]">Điểm phù hợp tối thiểu</b>
            <div className="flex flex-wrap gap-2">
              {[
                { score: 0, label: 'Tất cả' },
                { score: 7, label: 'Từ 7' },
                { score: 8, label: 'Từ 8' },
                { score: 9, label: 'Từ 9' },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    handleMinScoreChange(s.score);
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                    filter.minScore === s.score
                      ? 'bg-[#0E7C6B] text-white shadow-xs'
                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Loại quà */}
          <div className="space-y-2.5 py-4">
            <b className="text-sm font-bold text-[#1C1F26]">Loại quà</b>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'do-dung', label: 'Đồ dùng' },
                { id: 'an-uong', label: 'Ăn uống' },
                { id: 'trang-tri', label: 'Trang trí' },
                { id: 'trai-nghiem', label: 'Trải nghiệm' },
                { id: 'voucher', label: 'Voucher' },
                { id: 'thu-cong', label: 'Thủ công' },
              ].map((c) => {
                const isSelected = filter.categories.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      handleToggleCategory(c.id);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-[#0E7C6B] text-white shadow-xs'
                        : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Ý nghĩa */}
          <div className="space-y-2.5 py-4">
            <b className="text-sm font-bold text-[#1C1F26]">Ý nghĩa gửi gắm</b>
            <div className="flex flex-wrap gap-2">
              {['Biết ơn', 'Thăng tiến', 'Bình an', 'Sức khoẻ', 'May mắn', 'Yêu thương'].map(
                (m) => {
                  const isSelected = filter.meanings.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        handleToggleMeaning(m);
                      }}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-[#0E7C6B] text-white shadow-xs'
                          : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                      }`}
                    >
                      {m}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* 6. Sàn & Giao hàng */}
          <div className="space-y-2.5 py-4">
            <b className="text-sm font-bold text-[#1C1F26]">Sàn & giao hàng</b>
            <div className="flex flex-wrap gap-2">
              {(['Shopee', 'TikTok Shop', 'Lazada'] as MerchantPlatform[]).map((merchant) => {
                const isSelected = filter.merchants.includes(merchant);
                return (
                  <button
                    key={merchant}
                    type="button"
                    onClick={() => {
                      handleToggleMerchant(merchant);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-[#0E7C6B] text-white shadow-xs'
                        : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                    }`}
                  >
                    {merchant}
                  </button>
                );
              })}

              {['Freeship', 'Giao 2h', 'Có thiệp'].map((badge) => {
                const isSelected = filter.delivery.includes(badge);
                return (
                  <button
                    key={badge}
                    type="button"
                    onClick={() => {
                      handleToggleDelivery(badge);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-[#0E7C6B] text-white shadow-xs'
                        : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                    }`}
                  >
                    {badge}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-[#EFECE6] bg-[#F7F5F0] p-4 px-6">
          <button
            type="button"
            onClick={() => {
              dispatch(setFilterOpen(false));
            }}
            className="w-full cursor-pointer rounded-full bg-[#0E7C6B] py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#0A5F52]"
          >
            Xem {filteredProducts.length} món phù hợp
          </button>
        </div>
      </section>
    </div>
  );
};
