'use client';

import { useState } from 'react';
import { CheckIcon, SettingsIcon, SparkleIcon } from '@/components/icons';
import type { MatchingRuleConfig } from '../types';

type AdminMatchingRulesProps = {
  rules: MatchingRuleConfig[];
  onUpdateRule: (id: number, scoreDelta: number, isActive: boolean) => Promise<boolean>;
  isLoading?: boolean;
};

const getTierBadge = (tier: number) => {
  switch (tier) {
    case 1: {
      return {
        label: 'Tầng 1: Lọc cứng & Loại trừ',
        color: 'bg-emerald-50 text-[#0E7C6B] border-emerald-200/80',
      };
    }
    case 2: {
      return {
        label: 'Tầng 2: Điểm phù hợp & Cảm xúc',
        color: 'bg-indigo-50 text-[#3B44B0] border-indigo-200/80',
      };
    }
    case 3: {
      return {
        label: 'Tầng 3: Tối ưu MMR & Đa dạng',
        color: 'bg-purple-50 text-[#7C3AED] border-purple-200/80',
      };
    }
    default: {
      return { label: `Tầng ${tier}`, color: 'bg-gray-50 text-gray-700 border-gray-200' };
    }
  }
};

const getSliderBounds = (ruleCode: string) => {
  if (ruleCode === 'DUPLICATE_GIFT_PENALTY') {
    return { min: -5, max: 0, step: 0.1 };
  }
  if (ruleCode === 'MMR_DIVERSITY') {
    return { min: 0.1, max: 1, step: 0.05 };
  }
  return { min: 0, max: 4, step: 0.1 };
};

export const AdminMatchingRules = ({ rules, onUpdateRule }: AdminMatchingRulesProps) => {
  const [localRules, setLocalRules] = useState<MatchingRuleConfig[]>(rules);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [successId, setSuccessId] = useState<number | null>(null);

  // Sync when prop updates
  if (rules.length > 0 && localRules.length === 0) {
    setLocalRules(rules);
  }

  const handleScoreChange = (id: number, val: number) => {
    setLocalRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, scoreDelta: Number(val.toFixed(2)) } : r)),
    );
  };

  const handleToggleActive = (id: number, active: boolean) => {
    setLocalRules((prev) => prev.map((r) => (r.id === id ? { ...r, isActive: active } : r)));
  };

  const handleSave = async (rule: MatchingRuleConfig) => {
    setSavingId(rule.id);
    const ok = await onUpdateRule(rule.id, rule.scoreDelta, rule.isActive);
    setSavingId(null);
    if (ok) {
      setSuccessId(rule.id);
      setTimeout(() => {
        setSuccessId(null);
      }, 2500);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E7E3DA] bg-gradient-to-b from-white to-[#FDFCFB] p-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)]">
      <div className="flex flex-col gap-3 border-b border-[#F0ECE1] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 text-[#0E7C6B] shadow-xs">
            <SettingsIcon size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-[#1C1F26]">
                Cấu hình Trọng số Thuật toán Matching (Playground)
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E2F1EE] px-2 py-0.5 text-[10px] font-bold text-[#0E7C6B]">
                <SparkleIcon size={11} />
                Live SQL Config
              </span>
            </div>
            <p className="text-xs font-medium text-[#6F7582]">
              Kéo thanh trượt điều chỉnh điểm số cộng/trừ và hệ số đa dạng hóa $\lambda$ theo thời
              gian thực
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start text-xs font-bold text-[#5B6170]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span>7 Quy tắc đang kiểm soát</span>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {localRules.map((rule) => {
          const isSaving = savingId === rule.id;
          const isSuccess = successId === rule.id;
          const tierInfo = getTierBadge(rule.tierLevel);
          const bounds = getSliderBounds(rule.ruleCode);
          const isLambda = rule.ruleCode === 'MMR_DIVERSITY';

          return (
            <div
              key={rule.id}
              className={`group relative rounded-2xl border p-5 transition-all duration-300 ${
                rule.isActive
                  ? 'border-[#E7E3DA] bg-white shadow-xs hover:border-[#0E7C6B]/40 hover:shadow-md'
                  : 'border-dashed border-gray-300 bg-gray-50/60 opacity-60'
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Rule Info */}
                <div className="max-w-xl space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#E2F1EE] px-2 py-0.5 font-mono text-xs font-extrabold text-[#0E7C6B]">
                      {rule.ruleCode}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tierInfo.color}`}
                    >
                      {tierInfo.label}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#1C1F26] transition-colors group-hover:text-[#0E7C6B]">
                    {rule.ruleName}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#6F7582]">
                    <span>
                      Giới hạn trần:{' '}
                      <strong className="text-[#1C1F26]">
                        {rule.maxCap === null ? 'Không giới hạn' : `${rule.maxCap}đ`}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Interactive Controls (Slider + Number input + Switch + Save) */}
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  {/* Slider Control */}
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={bounds.min}
                      max={bounds.max}
                      step={bounds.step}
                      value={rule.scoreDelta}
                      onChange={(e) => {
                        handleScoreChange(rule.id, Number(e.target.value));
                      }}
                      disabled={!rule.isActive}
                      className="h-2 w-28 cursor-pointer appearance-none rounded-lg bg-[#EFECE6] accent-[#0E7C6B] disabled:opacity-50 sm:w-36"
                    />

                    {/* Live Value Tag */}
                    <div className="flex items-center gap-1 rounded-xl border border-[#DAD6CE] bg-[#FAF8F5] px-2.5 py-1">
                      <input
                        type="number"
                        step={bounds.step}
                        value={rule.scoreDelta}
                        onChange={(e) => {
                          handleScoreChange(rule.id, Number(e.target.value) || 0);
                        }}
                        disabled={!rule.isActive}
                        className="w-14 text-center font-mono text-xs font-extrabold text-[#1C1F26] focus:outline-hidden disabled:bg-transparent"
                      />
                      <span className="text-[11px] font-bold text-[#0E7C6B]">
                        {isLambda ? 'λ' : 'đ'}
                      </span>
                    </div>
                  </div>

                  {/* iOS Style Toggle Switch */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-label={`Bật hoặc tắt quy tắc #${rule.id}`}
                      aria-checked={rule.isActive}
                      onClick={() => {
                        handleToggleActive(rule.id, !rule.isActive);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                        rule.isActive ? 'bg-[#0E7C6B]' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          rule.isActive ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span className="text-xs font-bold text-[#1C1F26]">
                      {rule.isActive ? 'Bật' : 'Tắt'}
                    </span>
                  </div>

                  {/* Save Button */}
                  <button
                    type="button"
                    onClick={async () => {
                      await handleSave(rule);
                    }}
                    disabled={isSaving}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold shadow-xs transition-all duration-200 hover:-translate-y-0.5 ${
                      isSuccess
                        ? 'border border-[#C3E4CD] bg-[#E8F4EC] text-[#1E6B3A]'
                        : 'bg-[#1C1F26] text-white hover:bg-black active:translate-y-0'
                    }`}
                  >
                    {isSaving && (
                      <span className="flex items-center gap-1.5">
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Lưu...
                      </span>
                    )}
                    {!isSaving && isSuccess && (
                      <>
                        <CheckIcon size={14} strokeWidth={2.6} />
                        Đã lưu!
                      </>
                    )}
                    {!isSaving && !isSuccess && 'Cập nhật'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
