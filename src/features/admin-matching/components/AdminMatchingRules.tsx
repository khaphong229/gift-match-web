'use client';

import { useState } from 'react';
import { AdminDataCard } from '@/components/admin';
import { CheckIcon, SettingsIcon } from '@/components/icons';
import { Badge, Button } from '@/components/ui';
import type { MatchingRuleConfig } from '../types';

type AdminMatchingRulesProps = {
  rules: MatchingRuleConfig[];
  onUpdateRule: (
    id: number,
    scoreDelta: number,
    isActive: boolean,
    maxCap: number | null,
  ) => Promise<boolean>;
  isLoading?: boolean;
};

const getTierBadge = (tier: number): { label: string; variant: 'primary' | 'neutral' } => {
  switch (tier) {
    case 1: {
      return { label: 'Tầng 1 · Lọc cứng & Loại trừ', variant: 'primary' };
    }
    case 2: {
      return { label: 'Tầng 2 · Điểm phù hợp & Cảm xúc', variant: 'neutral' };
    }
    case 3: {
      return { label: 'Tầng 3 · Đa dạng hóa kết quả', variant: 'neutral' };
    }
    default: {
      return { label: `Tầng ${tier}`, variant: 'neutral' };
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

const RULE_CODE_LABELS: Record<string, string> = {
  INTEREST_MATCH: 'Khớp sở thích',
  MEANING_MATCH: 'Khớp thông điệp',
  BUDGET_FIT: 'Trong ngân sách',
  BUDGET_PROXIMITY: 'Sát mức ngân sách',
  RATING_BONUS: 'Đánh giá cao',
  DUPLICATE_GIFT_PENALTY: 'Tránh trùng quà cũ',
  MMR_DIVERSITY: 'Độ đa dạng kết quả',
  OCCASION_MATCH: 'Phù hợp dịp tặng',
  RELATIONSHIP_MATCH: 'Phù hợp mối quan hệ',
  AGE_GROUP_MATCH: 'Phù hợp độ tuổi',
  AVOID_FILTER: 'Loại trừ điều cần tránh',
  HARD_AVOID_FILTER: 'Loại trừ điều cần tránh',
};

const formatRuleCodeBadge = (ruleCode: string, id: number): string =>
  RULE_CODE_LABELS[ruleCode.toUpperCase()] ?? `Quy tắc #${id}`;

const normalizeRuleScores = (items: MatchingRuleConfig[]): MatchingRuleConfig[] =>
  items.map((item) => ({
    ...item,
    scoreDelta: Number(item.scoreDelta.toFixed(2)),
  }));

export const AdminMatchingRules = ({ rules, onUpdateRule }: AdminMatchingRulesProps) => {
  const [prevRules, setPrevRules] = useState<MatchingRuleConfig[]>(rules);
  const [localRules, setLocalRules] = useState<MatchingRuleConfig[]>(() =>
    normalizeRuleScores(rules),
  );
  const [savingId, setSavingId] = useState<number | null>(null);
  const [successId, setSuccessId] = useState<number | null>(null);

  if (rules !== prevRules) {
    setPrevRules(rules);
    setLocalRules(normalizeRuleScores(rules));
  }

  const handleScoreChange = (id: number, val: number) => {
    setLocalRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, scoreDelta: Number(val.toFixed(2)) } : r)),
    );
  };

  const handleMaxCapChange = (id: number, raw: string) => {
    const trimmed = raw.trim();
    const parsed = trimmed === '' ? null : Number(trimmed);
    if (parsed !== null && !Number.isFinite(parsed)) {
      return;
    }
    setLocalRules((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, maxCap: parsed === null ? null : Number(parsed.toFixed(2)) } : r,
      ),
    );
  };

  const handleToggleActive = (id: number, active: boolean) => {
    setLocalRules((prev) => prev.map((r) => (r.id === id ? { ...r, isActive: active } : r)));
  };

  const handleSave = async (rule: MatchingRuleConfig) => {
    setSavingId(rule.id);
    const ok = await onUpdateRule(rule.id, rule.scoreDelta, rule.isActive, rule.maxCap);
    setSavingId(null);
    if (ok) {
      setSuccessId(rule.id);
      setTimeout(() => {
        setSuccessId(null);
      }, 2500);
    }
  };

  return (
    <AdminDataCard
      toolbar={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
              <SettingsIcon size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gm-ink">Cấu hình trọng số chấm điểm gợi ý</h3>
              <p className="text-xs font-medium text-gm-ink-muted">
                Điều chỉnh điểm ưu tiên theo từng tiêu chí và mức độ đa dạng kết quả gợi ý
              </p>
            </div>
          </div>

          <Badge variant="neutral">{localRules.length} quy tắc</Badge>
        </div>
      }
    >
      <div className="space-y-3 p-5 sm:p-6">
        {localRules.map((rule) => {
          const isSaving = savingId === rule.id;
          const isSuccess = successId === rule.id;
          const tierInfo = getTierBadge(rule.tierLevel);
          const bounds = getSliderBounds(rule.ruleCode);
          const isLambda = rule.ruleCode === 'MMR_DIVERSITY';

          return (
            <div
              key={rule.id}
              className={`rounded-gm-card border p-4.5 transition-colors sm:p-5 ${
                rule.isActive
                  ? 'border-gm-outline bg-gm-surface hover:border-gm-primary/40'
                  : 'border-dashed border-gm-outline bg-gm-canvas opacity-70'
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Rule Info */}
                <div className="max-w-xl space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-gm-primary-soft px-2 py-0.5 text-xs font-bold text-gm-primary-ink">
                      {formatRuleCodeBadge(rule.ruleCode, rule.id)}
                    </span>
                    <Badge variant={tierInfo.variant}>{tierInfo.label}</Badge>
                  </div>
                  <div className="text-sm font-bold text-gm-ink">{rule.ruleName}</div>
                  <div className="text-xs text-gm-ink-muted">
                    Giới hạn trần:{' '}
                    <strong className="text-gm-ink tabular-nums">
                      {rule.maxCap === null ? 'Không giới hạn' : `${rule.maxCap}đ`}
                    </strong>
                  </div>
                </div>

                {/* Interactive Controls */}
                <div className="flex flex-wrap items-center gap-4 sm:gap-5">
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
                      aria-label={`Thanh trượt trọng số ${rule.ruleName}`}
                      className="h-2 w-28 cursor-pointer appearance-none rounded-lg bg-gm-surface-muted accent-gm-primary disabled:opacity-50 sm:w-36"
                    />

                    <div className="flex items-center gap-1 rounded-xl border border-gm-outline bg-gm-canvas px-2.5 py-1 focus-within:border-gm-primary">
                      <input
                        type="number"
                        step={bounds.step}
                        value={rule.scoreDelta}
                        onChange={(e) => {
                          handleScoreChange(rule.id, Number(e.target.value) || 0);
                        }}
                        disabled={!rule.isActive}
                        aria-label={`Giá trị trọng số ${rule.ruleName}`}
                        className="w-16 bg-transparent text-center font-mono text-base font-bold text-gm-ink tabular-nums focus:outline-hidden disabled:opacity-60 sm:w-14 sm:text-xs"
                      />
                      <span className="text-[11px] font-bold text-gm-primary-ink">
                        {isLambda ? 'λ' : 'đ'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 rounded-xl border border-gm-outline bg-gm-canvas px-2.5 py-1 focus-within:border-gm-primary">
                      <span className="text-[11px] font-semibold text-gm-ink-muted">Trần:</span>
                      <input
                        type="number"
                        step={0.1}
                        placeholder="∞"
                        value={rule.maxCap ?? ''}
                        onChange={(e) => {
                          handleMaxCapChange(rule.id, e.target.value);
                        }}
                        disabled={!rule.isActive}
                        aria-label={`Giới hạn trần ${rule.ruleName}`}
                        className="w-14 bg-transparent text-center font-mono text-base font-bold text-gm-ink tabular-nums focus:outline-hidden disabled:opacity-60 sm:w-12 sm:text-xs"
                      />
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-label={`Bật hoặc tắt quy tắc #${rule.id}`}
                      aria-checked={rule.isActive}
                      onClick={() => {
                        handleToggleActive(rule.id, !rule.isActive);
                      }}
                      className={`relative inline-flex h-8 w-13 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent p-0.5 transition-colors duration-200 ease-in-out focus:outline-hidden ${
                        rule.isActive ? 'bg-gm-primary' : 'bg-gm-surface-muted'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                          rule.isActive ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span className="text-xs font-semibold text-gm-ink">
                      {rule.isActive ? 'Bật' : 'Tắt'}
                    </span>
                  </div>

                  {/* Save Button */}
                  <Button
                    variant={isSuccess ? 'secondary' : 'primary'}
                    size="sm"
                    isLoading={isSaving}
                    loadingText="Đang lưu..."
                    leftIcon={!isSaving && isSuccess ? <CheckIcon size={14} /> : undefined}
                    onClick={async () => {
                      await handleSave(rule);
                    }}
                  >
                    {isSuccess ? 'Đã lưu' : 'Cập nhật'}
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AdminDataCard>
  );
};
