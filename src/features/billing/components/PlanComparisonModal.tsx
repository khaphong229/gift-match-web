'use client';

/**
 * PlanComparisonModal — Bảng đối chiếu chi tiết quyền lợi giữa các gói (`FREE` / `PLUS` / `PRO`).
 *
 * Hiển thị trong `Modal` (`@/components/ui`) ngay trên `/goi-cao-cap`, tự động tổng hợp
 * các chỉ số định lượng (`maxRecipients`, `dailyFreeSpins`, `bonusCoins`) cùng các cờ mở rộng.
 */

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
 * Maps a subscription tier to its standardized `Badge` variant.
 *
 * @param tier - Subscription tier (`FREE` / `PLUS` / `PRO`).
 * @returns `Badge` variant name matching `BillingPlansView` and `PricingPlanCard`.
 */
const resolveTierBadgeVariant = (tier: SubscriptionTier): 'primary' | 'neutral' => {
  if (tier === 'PLUS') {
    return 'primary';
  }
  return 'neutral';
};

/**
 * Extracts dynamic extra feature keys exposed by backend plans outside core fields.
 *
 * @param plans - List of membership plans to compare.
 * @returns Deduplicated array of extra feature keys.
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
 * Formats a camelCase or snake_case feature key into a readable sentence-case label.
 *
 * @param rawKey - Dynamic feature key from `plan.features`.
 * @returns Readable label string.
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
 * Renders a boolean or dynamic feature value inside a comparison table cell.
 *
 * @param props - Dynamic feature value from a plan.
 * @returns Bare check/minus icon or formatted value element.
 */
const FeatureValueCell = (props: { value: unknown }): React.ReactNode => {
  if (typeof props.value === 'boolean') {
    return props.value ? (
      <AppIcon name="check" size={16} strokeWidth={2.5} className="text-gm-success" />
    ) : (
      <AppIcon name="minus" size={16} className="text-gm-ink-muted" />
    );
  }

  if (typeof props.value === 'number') {
    return <span className="font-semibold text-gm-ink">{formatCoinAmount(props.value)}</span>;
  }

  if (typeof props.value === 'string' && props.value.trim().length > 0) {
    return <span className="font-semibold text-gm-ink">{props.value}</span>;
  }

  return <span className="text-gm-ink-muted">—</span>;
};

/**
 * Maps subscription plan cycle days to its Vietnamese label.
 *
 * @param plan - Subscription plan DTO.
 * @returns Vietnamese billing cycle label.
 */
const renderCycleText = (plan: SubscriptionPlanDto): string => {
  if (plan.tier === 'FREE' || plan.billingCycleDays <= 0) {
    return 'Trọn đời';
  }
  if (plan.billingCycleDays === 30) {
    return '30 ngày / tháng';
  }
  if (plan.billingCycleDays === 365) {
    return '365 ngày / năm';
  }
  return `${plan.billingCycleDays} ngày`;
};

/**
 * Renders the detailed feature comparison modal across membership tiers.
 *
 * @param props - Plan catalog, active plan code, trial eligibility, and action handlers.
 * @returns Accessible modal dialog containing the comparison table.
 */
const STICKY_LABEL_COL_CLASS =
  'sticky left-0 z-10 min-w-[132px] max-w-[148px] bg-gm-surface pr-3 shadow-[2px_0_6px_rgba(28,31,38,0.04)] sm:static sm:min-w-0 sm:max-w-none sm:pr-4 sm:shadow-none';

export const PlanComparisonModal = (props: {
  isOpen: boolean;
  plans: SubscriptionPlanDto[];
  currentPlanCode: string;
  canStartTrial: boolean;
  onClose: () => void;
  onUpgradePlan: (plan: SubscriptionPlanDto) => void;
  onOpenTrial: (plan: SubscriptionPlanDto) => void;
}) => {
  const extraKeys = collectExtraFeatureKeys(props.plans);

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="xl"
      title="Bảng đối chiếu chi tiết quyền lợi"
      subtitle="So sánh đầy đủ hạn mức và tính năng giữa các gói FREE, PLUS và PRO."
    >
      <p className="mb-2 text-xs font-medium text-gm-ink-muted sm:hidden">
        ← Vuốt ngang để xem đầy đủ quyền lợi các gói →
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-160 border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gm-outline">
              <th
                scope="col"
                className={`${STICKY_LABEL_COL_CLASS} w-1/4 py-3 text-xs font-semibold text-gm-ink-muted`}
              >
                Quyền lợi &amp; tính năng
              </th>
              {props.plans.map((plan) => {
                const isCurrent = plan.code === props.currentPlanCode;
                return (
                  <th
                    key={plan.code}
                    scope="col"
                    aria-label={plan.name}
                    className="min-w-[156px] px-3 py-3 align-top"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={resolveTierBadgeVariant(plan.tier)}>{plan.tier}</Badge>
                        {isCurrent && <Badge variant="success">Đang dùng</Badge>}
                      </div>
                      <span className="text-base font-semibold text-gm-ink">{plan.name}</span>
                      <span className="text-lg font-semibold text-gm-primary-ink tabular-nums">
                        {formatCurrencyVnd(plan.price)}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-gm-outline">
            <tr>
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Chu kỳ gói
              </td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5 font-medium text-gm-ink-muted">
                  {renderCycleText(plan)}
                </td>
              ))}
            </tr>

            <tr>
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Số hồ sơ người nhận tối đa
              </td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5 font-semibold text-gm-ink tabular-nums">
                  {plan.features.maxRecipients < 0 || plan.features.maxRecipients >= 9999
                    ? 'Không giới hạn'
                    : plan.features.maxRecipients}
                </td>
              ))}
            </tr>

            <tr>
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Lượt Vòng quay miễn phí/ngày
              </td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5 font-semibold text-gm-ink tabular-nums">
                  {`${plan.features.dailyFreeSpins} lượt/ngày`}
                </td>
              ))}
            </tr>

            <tr>
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Gift Coin thưởng mỗi chu kỳ
              </td>
              {props.plans.map((plan) => (
                <td key={plan.code} className="px-3 py-3.5">
                  {plan.features.bonusCoins > 0 ? (
                    <CoinBadge amount={plan.features.bonusCoins} size="sm" showPlus />
                  ) : (
                    <span className="text-gm-ink-muted">—</span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Không quảng cáo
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
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Gợi ý AI chuyên sâu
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
              <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
                Hỗ trợ ưu tiên VIP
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
                <td className={`${STICKY_LABEL_COL_CLASS} py-3.5 font-semibold text-gm-ink`}>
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
              <td className={`${STICKY_LABEL_COL_CLASS} pt-4 font-semibold text-gm-ink-muted`}>
                Lựa chọn
              </td>
              {props.plans.map((plan) => {
                const isCurrent = plan.code === props.currentPlanCode;
                const isFree = plan.tier === 'FREE' || plan.price <= 0;

                if (isCurrent) {
                  return (
                    <td key={plan.code} className="px-3 pt-4">
                      <Badge variant="neutral">Đang dùng</Badge>
                    </td>
                  );
                }

                if (isFree) {
                  return (
                    <td key={plan.code} className="px-3 pt-4">
                      <span className="text-xs font-semibold text-gm-ink-muted">Miễn phí</span>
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
                        Nâng cấp gói này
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
                          Dùng thử miễn phí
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
