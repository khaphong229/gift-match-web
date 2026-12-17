'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { applySessionFilter, resetFilter } from '../slices/matchingSlice';
import type { MatchingFilter } from '../types';

const isMatchingSortBy = (value: string): value is MatchingFilter['sortBy'] =>
  value === 'match' ||
  value === 'price_asc' ||
  value === 'price_desc' ||
  value === 'rating' ||
  value === 'bestseller';

export const MatchingResultsToolbar = () => {
  const dispatch = useAppDispatch();
  const filter = useAppSelector((state) => state.matching.filter);

  const [minPriceInput, setMinPriceInput] = useState(
    filter.budgetMin > 0 ? String(filter.budgetMin) : '',
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    filter.budgetMax > 0 && filter.budgetMax < 5_000_000 ? String(filter.budgetMax) : '',
  );
  const [tierInput, setTierInput] = useState<string>(filter.tier ? String(filter.tier) : '');
  const [sortByInput, setSortByInput] = useState<MatchingFilter['sortBy']>(filter.sortBy);
  const [isApplying, setIsApplying] = useState(false);

  const handleApply = async () => {
    const parsedMin = minPriceInput.trim() === '' ? 0 : Math.max(0, Number(minPriceInput) || 0);
    const parsedMax =
      maxPriceInput.trim() === '' ? 5_000_000 : Math.max(0, Number(maxPriceInput) || 0);
    let parsedTier: 1 | 2 | undefined;
    if (tierInput === '1') {
      parsedTier = 1;
    } else if (tierInput === '2') {
      parsedTier = 2;
    }

    setIsApplying(true);
    try {
      await dispatch(
        applySessionFilter({
          budgetMin: parsedMin,
          budgetMax: parsedMax,
          tier: parsedTier,
          sortBy: sortByInput,
        }),
      );
    } finally {
      setIsApplying(false);
    }
  };

  const handleReset = () => {
    setMinPriceInput('');
    setMaxPriceInput('');
    setTierInput('');
    setSortByInput('match');
    dispatch(resetFilter());
  };

  const inputClass =
    'h-9 rounded-lg border border-gm-outline bg-gm-canvas px-2.5 text-xs font-medium text-gm-ink outline-none focus:border-gm-primary';

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-gm-tile border border-gm-outline bg-gm-surface px-4 py-3 shadow-gm-card-sm">
      <div className="flex flex-col gap-1">
        <label htmlFor="matching-min-price" className="text-[11px] font-bold text-gm-ink-secondary">
          Giá từ (đ)
        </label>
        <input
          id="matching-min-price"
          type="number"
          min={0}
          step={10_000}
          placeholder="0"
          value={minPriceInput}
          onChange={(e) => {
            setMinPriceInput(e.target.value);
          }}
          className={`${inputClass} w-32 tabular-nums`}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="matching-max-price" className="text-[11px] font-bold text-gm-ink-secondary">
          Đến (đ)
        </label>
        <input
          id="matching-max-price"
          type="number"
          min={0}
          step={10_000}
          placeholder="5000000"
          value={maxPriceInput}
          onChange={(e) => {
            setMaxPriceInput(e.target.value);
          }}
          className={`${inputClass} w-32 tabular-nums`}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="matching-tier-filter"
          className="text-[11px] font-bold text-gm-ink-secondary"
        >
          Tầng khớp
        </label>
        <select
          id="matching-tier-filter"
          value={tierInput}
          onChange={(e) => {
            setTierInput(e.target.value);
          }}
          className={inputClass}
        >
          <option value="">Tất cả</option>
          <option value="1">Tier 1 (Khớp sở thích)</option>
          <option value="2">Tier 2 (Mở rộng)</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="matching-sort-by" className="text-[11px] font-bold text-gm-ink-secondary">
          Sắp xếp
        </label>
        <select
          id="matching-sort-by"
          value={sortByInput}
          onChange={(e) => {
            if (isMatchingSortBy(e.target.value)) {
              setSortByInput(e.target.value);
            }
          }}
          className={inputClass}
        >
          <option value="match">Điểm phù hợp</option>
          <option value="price_asc">Giá tăng dần</option>
          <option value="price_desc">Giá giảm dần</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="primary" size="sm" disabled={isApplying} onClick={handleApply}>
          {isApplying ? 'Đang lọc...' : 'Áp dụng lọc'}
        </Button>
        <Button variant="secondary" size="sm" onClick={handleReset}>
          Đặt lại
        </Button>
      </div>
    </div>
  );
};
