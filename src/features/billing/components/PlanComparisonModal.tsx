'use client';

/**
 * PlanComparisonModal — Bảng đối chiếu chi tiết quyền lợi giữa các gói (`FREE` / `PLUS` / `PRO`).
 *
 * Hiển thị trong `Modal` (`@/components/ui`) ngay trên `/goi-cao-cap`, tự động tổng hợp
 * các chỉ số định lượng (`maxRecipients`, `dailyFreeSpins`, `bonusCoins`) cùng các cờ mở rộng.
 */

import { useTranslations } from 'next-intl';
import type * as React from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, Modal } from '@/components/ui';
import type { SubscriptionPlanDto, SubscriptionTier } from '@/features/billing/types';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

const CORE_FEATURE_KEYS = new Set([
  'maxRecipients',
  'dailyFreeSpins',
  'bonusCoins',
  'adFree',
  'aiDeepInsights',
  'prioritySupport',
]);

/**
 * Ánh xạ phân hạng gói sang biến thể màu của `Badge`.
 *
 * @param tier - Phân hạng gói (`FREE` / `PLUS` / `PRO`).
 * @returns Tên biến thể màu `Badge`.
 */
const resolveTierBadgeVariant = (tier: SubscriptionTier): 'warning' | 'discount' | 'neutral' => {
  if (tier === 'PRO') {
    return 'warning';
  }
  if (tier === 'PLUS') {
    return 'discount';
  }
  return 'neutral';
};

/**
 * Trích xuất danh sách các khóa mở rộng phát sinh thêm trong `plan.features` từ Backend.
 *
 * @param plans - Danh sách các gói thành viên cần đối chiếu.
 * @returns Mảng tên khóa tính năng bổ sung duy nhất.
 */
const collectExtraFeatureKeys = (plans: SubscriptionPlanDto[]): string[] => {
  const seen = new Set<string>();
  for (const plan of plans) {
    for (const key of Object.keys(plan.features)) {
      if (!CORE_FEATURE_KEYS.has(key)) {
        seen.add(key);
      }
    }
  }
  return [...seen];
};

/**
 * Chuyển đổi tên khóa camelCase/snake_case thành nhãn dễ đọc khi hiển thị dòng mở rộng.
 *
 * @param rawKey - Khóa thuộc tính động từ `features`.
 * @returns Chuỗi tiêu đề dòng đã chuẩn hóa chữ hoa đầu câu.
 */
const formatDynamicFeatureKey = (rawKey: string): string => {
  const spaced = rawKey
    .replaceAll('_', ' ')
    .replaceAll(/([a-z])([A-Z])/gu, '$1 $2')
    .trim();

  if (spaced.length === 0) {
    return rawKey;
  }

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

/**
 * Hiển thị ô giá trị boolean hoặc dữ liệu động trong bảng so sánh.
 *
 * @param props - Giá trị thuộc tính cần hiển thị.
 * @returns Phần tử biểu tượng hoặc chuỗi giá trị.
 */
const FeatureValueCell = (props: { value: unknown }): React.ReactNode => {
  if (typeof props.value === 'boolean') {
    return props.value ? (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F4EC] text-[#2E6B45]">
        <AppIcon name="check" size={14} strokeWidth={2.5} />
      </span>
    ) : (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#EFECE6] text-[#A9AEB8]">
        <AppIcon name="minus" size={14} />
      </span>
    );
  }

  if (typeof props.value === 'number') {
    return <span className="font-bold text-[#1C1F26]">{formatCoinAmount(props.value)}</span>;
  }

  if (typeof props.value === 'string' && props.value.trim().length > 0) {
    return <span className="font-semibold text-[#1C1F26]">{props.value}</span>;
  }

  return <span className="text-[#A9AEB8]">—</span>;
};

/**
 * Hộp thoại bảng so sánh chi tiết quyền lợi giữa các gói thành viên.
 *
 * @param props - Danh sách gói, gói đang dùng, điều kiện dùng thử và các callback hành động.
 * @returns Hộp thoại Modal chứa bảng đối chiếu quyền lợi.
 */
export const PlanComparisonModal = (props: {
  isOpen: boolean;
  plans: SubscriptionPlanDto[];
  currentPlanCode: string;
  canStartTrial: boolean;
  onClose: () => void;
  onUpgradePlan: (plan: SubscriptionPlanDto) => void;
  onOpenTrial: (plan: SubscriptionPlanDto) => void;
}) => {
  const t = useTranslations('Billing');
  const extraKeys = collectExtraFeatureKeys(props.plans);

  const renderCycleText = (plan: SubscriptionPlanDto): string => {
    if (plan.tier === 'FREE' || plan.billingCycleDays <= 0) {
      return t('compare_cycle_forever');
    }
    if (plan.billingCycleDays === 30) {
      return t('compare_cycle_30_days');
    }
    if (plan.billingCycleDays === 365) {
      return t('compare_cycle_365_days');
    }
    return t('compare_cycle_days', { days: plan.billingCycleDays });
  };

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="xl"
      title={t('compare_modal_title')}
      subtitle={t('compare_modal_subtitle')}
      footer={
        <div className="flex items-center justify-end">
          <Button variant="secondary" size="md" onClick={props.onClose}>
            {t('compare_close_btn')}
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E2DED6]">
              <th
                scope="col"
                className="w-1/4 py-3 pr-4 text-xs font-bold text-[#5B6170] uppercase"
              >
                {t('compare_col_feature')}
              </th>
              {props.plans.map((plan) => {
                const isCurrent = plan.code === props.currentPlanCode;
                return (
                  <th
                    key={plan.code}
                    scope="col"
                    aria-label={plan.name}
                    className="px-3 py-3 align-top"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={resolveTierBadgeVariant(plan.tier)}>{plan.tier}</Badge>
                        {isCurrent && <Badge variant="success">{t('cta_current_plan')}</Badge>}
                      </div>
                      <span className="text-base font-extrabold text-[#1C1F26]">{plan.name}</span>
                      <span className="text-lg font-bold text-[#0E7C6B]">
                        {formatCurrencyVnd(plan.price)}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EFECE6]">
            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">{t('compare_row_cycle')}</td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5 font-medium text-[#5B6170]">
                  {renderCycleText(plan)}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">
                {t('compare_row_recipients')}
              </td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5 font-bold text-[#1C1F26]">
                  {plan.features.maxRecipients < 0 || plan.features.maxRecipients >= 9999
                    ? t('compare_unlimited')
                    : plan.features.maxRecipients}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">{t('compare_row_spins')}</td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5 font-bold text-[#1C1F26]">
                  {t('entitlement_spins_value', { count: plan.features.dailyFreeSpins })}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">{t('compare_row_coins')}</td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5">
                  {plan.features.bonusCoins > 0 ? (
                    <CoinBadge amount={plan.features.bonusCoins} size="sm" showPlus />
                  ) : (
                    <span className="text-[#A9AEB8]">—</span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">
                {t('compare_row_ad_free')}
              </td>
              {props.plans.map((plan) => {
                const val =
                  typeof plan.features.adFree === 'boolean'
                    ? plan.features.adFree
                    : plan.tier !== 'FREE';
                return (
                  <td key={plan.code} className="px-3 py-3.5">
                    <FeatureValueCell value={val} />
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">
                {t('compare_row_ai_deep')}
              </td>
              {props.plans.map((plan) => {
                const val =
                  typeof plan.features.aiDeepInsights === 'boolean'
                    ? plan.features.aiDeepInsights
                    : plan.tier !== 'FREE';
                return (
                  <td key={plan.code} className="px-3 py-3.5">
                    <FeatureValueCell value={val} />
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">
                {t('compare_row_priority_support')}
              </td>
              {props.plans.map((plan) => {
                const val =
                  typeof plan.features.prioritySupport === 'boolean'
                    ? plan.features.prioritySupport
                    : plan.tier === 'PRO';
                return (
                  <td key={plan.code} className="px-3 py-3.5">
                    <FeatureValueCell value={val} />
                  </td>
                );
              })}
            </tr>

            {extraKeys.map((extraKey) => (
              <tr key={extraKey}>
                <td className="py-3.5 pr-4 font-semibold text-[#1C1F26]">
                  {formatDynamicFeatureKey(extraKey)}
                </td>
                {props.plans.map((plan) => (
                  <td key={plan.code} className="px-3 py-3.5">
                    <FeatureValueCell value={plan.features[extraKey]} />
                  </td>
                ))}
              </tr>
            ))}

            {/* Dòng thao tác nhanh từng gói */}
            <tr>
              <td className="pt-4 pr-4 font-bold text-[#5B6170]">{t('compare_row_action')}</td>
              {props.plans.map((plan) => {
                const isCurrent = plan.code === props.currentPlanCode;
                const isFree = plan.tier === 'FREE' || plan.price <= 0;

                if (isCurrent) {
                  return (
                    <td key={plan.code} className="px-3 pt-4">
                      <Badge variant="neutral">{t('cta_current_plan')}</Badge>
                    </td>
                  );
                }

                if (isFree) {
                  return (
                    <td key={plan.code} className="px-3 pt-4">
                      <span className="text-xs font-semibold text-[#5B6170]">
                        {t('plan_free_name')}
                      </span>
                    </td>
                  );
                }

                return (
                  <td key={plan.code} className="px-3 pt-4">
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          props.onClose();
                          props.onUpgradePlan(plan);
                        }}
                      >
                        {t('cta_upgrade_plan')}
                      </Button>

                      {props.canStartTrial && (
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<AppIcon name="sparkle" size={14} />}
                          onClick={() => {
                            props.onClose();
                            props.onOpenTrial(plan);
                          }}
                        >
                          {t('cta_start_trial')}
                        </Button>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
};
