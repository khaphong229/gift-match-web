'use client';

/**
 * MỤC 2 — Màn hình Quản lý Gói đăng ký Pro (`/admin/subscription-plans`):
 * - Khóa nút tắt gói mặc định `FREE`.
 * - Gắn nhãn lịch sử cho `PLUS_MONTHLY` (chỉ cho tắt nếu còn bật, không cho sửa).
 * - Biểu mẫu Tạo / Chỉnh sửa gói Pro khóa cứng `tier = 'PRO'` và chu kỳ `30` hoặc `365` ngày.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  CoinBadge,
  EmptyState,
  InlineAlert,
  Modal,
  SearchInput,
} from '@/components/ui';
import {
  clearAdminModuleErrors,
  createAdminProPlan,
  deactivateAdminLegacyPlan,
  fetchAdminSubscriptionPlans,
  updateAdminProPlan,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminSubscriptionPlanItemDto,
  AdminUpsertProPlanInput,
} from '@/features/admin-billing/types/adminM09.types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { AdminProSubscriptionPlanValidation } from '@/validations/AdminBillingValidation';
import { parseFormInt, trimToNull, trimToUndefined } from '../utils/adminFormParsers';
import { AdminBillingShell } from './shared/AdminBillingShell';

/**
 * Renders the Pro plan numeric benefits fieldset (`maxRecipients`, `dailyFreeSpins`, `bonusCoins`).
 *
 * @param props - Controlled string values and setters for the three Pro benefits.
 * @returns Benefits fieldset card.
 */
const ProPlanBenefitsFields = (props: {
  maxRecipients: string;
  dailyFreeSpins: string;
  bonusCoins: string;
  onChangeMaxRecipients: (next: string) => void;
  onChangeDailyFreeSpins: (next: string) => void;
  onChangeBonusCoins: (next: string) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4">
      <p className="mb-2.5 text-xs font-extrabold text-[#1C1F26]">{t('plans_benefits_heading')}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="pro-benefit-recipients"
            className="mb-1 block text-xs font-semibold text-[#5B6170]"
          >
            {t('plans_benefit_max_recipients')}
          </label>
          <input
            id="pro-benefit-recipients"
            type="number"
            min={0}
            value={props.maxRecipients}
            onChange={(e) => {
              props.onChangeMaxRecipients(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
          />
        </div>

        <div>
          <label
            htmlFor="pro-benefit-spins"
            className="mb-1 block text-xs font-semibold text-[#5B6170]"
          >
            {t('plans_benefit_daily_spins')}
          </label>
          <input
            id="pro-benefit-spins"
            type="number"
            min={0}
            value={props.dailyFreeSpins}
            onChange={(e) => {
              props.onChangeDailyFreeSpins(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
          />
        </div>

        <div>
          <label
            htmlFor="pro-benefit-coins"
            className="mb-1 block text-xs font-semibold text-[#5B6170]"
          >
            {t('plans_benefit_bonus_coins')}
          </label>
          <input
            id="pro-benefit-coins"
            type="number"
            min={0}
            value={props.bonusCoins}
            onChange={(e) => {
              props.onChangeBonusCoins(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Resolves initial Pro plan code from an optional editing plan.
 *
 * @param plan - Optional editing plan DTO.
 * @returns `'PRO_YEARLY'` or `'PRO_MONTHLY'`.
 */
const resolveInitialProCode = (
  plan: AdminSubscriptionPlanItemDto | null,
): 'PRO_MONTHLY' | 'PRO_YEARLY' =>
  plan?.code === 'PRO_YEARLY' || plan?.billingCycleDays === 365 ? 'PRO_YEARLY' : 'PRO_MONTHLY';

type ProPlanFormDraft = {
  code: 'PRO_MONTHLY' | 'PRO_YEARLY';
  name: string;
  description: string;
  priceVnd: string;
  trialDays: string;
  isActive: boolean;
  maxRecipients: string;
  dailyFreeSpins: string;
  bonusCoins: string;
  reason: string;
};

/**
 * Creates the initial controlled draft state for `ProPlanFormModal`.
 *
 * @param plan - Optional editing plan DTO.
 * @returns Initial form draft values.
 */
const createInitialProPlanDraft = (plan: AdminSubscriptionPlanItemDto | null): ProPlanFormDraft => {
  if (!plan) {
    return {
      code: 'PRO_MONTHLY',
      name: 'GiftMatch Pro',
      description: '',
      priceVnd: '99000',
      trialDays: '0',
      isActive: true,
      maxRecipients: '50',
      dailyFreeSpins: '3',
      bonusCoins: '300',
      reason: '',
    };
  }

  return {
    code: resolveInitialProCode(plan),
    name: plan.name,
    description: plan.description ?? '',
    priceVnd: String(plan.priceVnd),
    trialDays: String(plan.trialDays),
    isActive: plan.isActive,
    maxRecipients: String(plan.benefits.maxRecipients),
    dailyFreeSpins: String(plan.benefits.dailyFreeSpins),
    bonusCoins: String(plan.benefits.bonusCoins),
    reason: '',
  };
};

/**
 * Renders the Create / Edit Pro Subscription Plan modal (`tier` locked to `'PRO'`, `30 | 365` days).
 *
 * @param props - Open state, optional editing Pro plan, loading/error states, and submit callback.
 * @returns Pro plan editor modal.
 */
const ProPlanFormModal = (props: {
  isOpen: boolean;
  editingPlan: AdminSubscriptionPlanItemDto | null;
  isSubmitting: boolean;
  mutationError: string | null;
  onClose: () => void;
  onSubmit: (input: AdminUpsertProPlanInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const plan = props.editingPlan;

  const [draft, setDraft] = useState<ProPlanFormDraft>(() => createInitialProPlanDraft(plan));
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<ProPlanFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminProSubscriptionPlanValidation.safeParse({
      expectedVersion: plan?.version,
      code: draft.code,
      tier: 'PRO',
      name: draft.name.trim(),
      description: trimToNull(draft.description),
      priceVnd: parseFormInt(draft.priceVnd, 0),
      billingCycleDays: draft.code === 'PRO_YEARLY' ? 365 : 30,
      trialDays: parseFormInt(draft.trialDays, 0),
      isActive: draft.isActive,
      benefits: {
        maxRecipients: parseFormInt(draft.maxRecipients, 0),
        dailyFreeSpins: parseFormInt(draft.dailyFreeSpins, 0),
        bonusCoins: parseFormInt(draft.bonusCoins, 0),
      },
      reason: trimToUndefined(draft.reason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmit({
      id: plan?.id,
      expectedVersion: plan?.version,
      code: parsed.data.code,
      tier: 'PRO',
      name: parsed.data.name,
      description: parsed.data.description,
      priceVnd: parsed.data.priceVnd,
      billingCycleDays: parsed.data.billingCycleDays,
      trialDays: parsed.data.trialDays,
      isActive: parsed.data.isActive,
      benefits: parsed.data.benefits,
      reason: parsed.data.reason,
    });
  };

  const alertMessage = validationError ?? props.mutationError;
  const modalSubtitle = plan
    ? t('plans_edit_modal_subtitle', { code: plan.code, version: plan.version })
    : t('plans_create_modal_subtitle');

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      onClose={props.onClose}
      title={plan ? t('plans_edit_modal_title') : t('plans_create_modal_title')}
      subtitle={modalSubtitle}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {alertMessage !== null && (
          <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="pro-plan-code" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('plans_field_cycle')} *
            </label>
            <select
              id="pro-plan-code"
              disabled={Boolean(plan)}
              value={draft.code}
              onChange={(e) => {
                patchDraft({
                  code: e.target.value === 'PRO_YEARLY' ? 'PRO_YEARLY' : 'PRO_MONTHLY',
                });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26] disabled:bg-[#EFECE6]"
            >
              <option value="PRO_MONTHLY">{t('plans_cycle_monthly')}</option>
              <option value="PRO_YEARLY">{t('plans_cycle_yearly')}</option>
            </select>
          </div>

          <div>
            <label htmlFor="pro-plan-name" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('plans_field_name')} *
            </label>
            <input
              id="pro-plan-name"
              type="text"
              value={draft.name}
              onChange={(e) => {
                patchDraft({ name: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="pro-plan-price" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('plans_field_price_vnd')} *
            </label>
            <input
              id="pro-plan-price"
              type="number"
              min={1}
              value={draft.priceVnd}
              onChange={(e) => {
                patchDraft({ priceVnd: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="pro-plan-trial" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('plans_field_trial_days')}
            </label>
            <input
              id="pro-plan-trial"
              type="number"
              min={0}
              max={365}
              value={draft.trialDays}
              onChange={(e) => {
                patchDraft({ trialDays: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <ProPlanBenefitsFields
          maxRecipients={draft.maxRecipients}
          dailyFreeSpins={draft.dailyFreeSpins}
          bonusCoins={draft.bonusCoins}
          onChangeMaxRecipients={(next) => {
            patchDraft({ maxRecipients: next });
          }}
          onChangeDailyFreeSpins={(next) => {
            patchDraft({ dailyFreeSpins: next });
          }}
          onChangeBonusCoins={(next) => {
            patchDraft({ bonusCoins: next });
          }}
        />

        <div>
          <label htmlFor="pro-plan-desc" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('plans_field_description')}
          </label>
          <textarea
            id="pro-plan-desc"
            rows={2}
            value={draft.description}
            onChange={(e) => {
              patchDraft({ description: e.target.value });
            }}
            className="w-full rounded-xl border border-[#C9C5BD] bg-white p-3 text-sm text-[#1C1F26]"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={(e) => {
              patchDraft({ isActive: e.target.checked });
            }}
            className="h-4 w-4 accent-[#0E7C6B]"
          />
          <span>{t('plans_field_is_active')}</span>
        </label>

        <div>
          <label htmlFor="pro-plan-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="pro-plan-reason"
            type="text"
            value={draft.reason}
            onChange={(e) => {
              patchDraft({ reason: e.target.value });
            }}
            placeholder={t('common_audit_reason_placeholder')}
            className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={props.isSubmitting}>
            {t('common_save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Renders the Admin Subscription Plans management screen (`/admin/subscription-plans`).
 *
 * @returns Subscription plans management screen.
 */
export const AdminSubscriptionPlansView = () => {
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const plansState = useAppSelector((state) => state.adminBilling.plans);

  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'FREE' | 'PRO'>('ALL');
  const [includeInactive, setIncludeInactive] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminSubscriptionPlanItemDto | null>(null);

  useEffect(() => {
    void dispatch(
      fetchAdminSubscriptionPlans({
        includeInactive,
        tier: tierFilter === 'ALL' ? undefined : tierFilter,
      }),
    );
  }, [dispatch, includeInactive, tierFilter]);

  const handlePlanSubmit = async (input: AdminUpsertProPlanInput) => {
    if (editingPlan && typeof input.expectedVersion === 'number') {
      const res = await dispatch(
        updateAdminProPlan({
          ...input,
          id: editingPlan.id,
          expectedVersion: input.expectedVersion,
        }),
      );
      if (res.meta.requestStatus === 'fulfilled') {
        setModalOpen(false);
      }
      return;
    }

    const res = await dispatch(createAdminProPlan(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setModalOpen(false);
    }
  };

  return (
    <AdminBillingShell
      title={t('plans_page_title')}
      subtitle={t('plans_page_subtitle')}
      actions={
        <Button
          variant="primary"
          size="sm"
          leftIcon={<AppIcon name="plus" size={15} />}
          onClick={() => {
            dispatch(clearAdminModuleErrors());
            setEditingPlan(null);
            setModalOpen(true);
          }}
        >
          {t('plans_create_btn')}
        </Button>
      }
    >
      {plansState.error && (
        <InlineAlert
          variant="error"
          title={t('common_error_title')}
          message={plansState.error}
          actionLabel={t('common_retry')}
          onActionClick={() => {
            void dispatch(fetchAdminSubscriptionPlans({ includeInactive }));
          }}
        />
      )}

      <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-60 flex-1">
            <SearchInput
              value={search}
              placeholder={t('plans_search_placeholder')}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              onSubmit={() => {
                void dispatch(
                  fetchAdminSubscriptionPlans({
                    includeInactive,
                    tier: tierFilter === 'ALL' ? undefined : tierFilter,
                    search: trimToUndefined(search),
                  }),
                );
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={tierFilter}
              onChange={(e) => {
                const v = e.target.value;
                setTierFilter(v === 'FREE' || v === 'PRO' ? v : 'ALL');
              }}
              className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
            >
              <option value="ALL">{t('plans_filter_tier_all')}</option>
              <option value="PRO">PRO</option>
              <option value="FREE">FREE</option>
            </select>

            <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#1C1F26]">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => {
                  setIncludeInactive(e.target.checked);
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('plans_filter_include_inactive')}</span>
            </label>
          </div>
        </div>

        {plansState.status !== 'loading' && plansState.items.length === 0 && (
          <EmptyState
            mascotVariant="empty"
            mascotSize={92}
            title={t('plans_empty_title')}
            description={t('plans_empty_desc')}
          />
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plansState.items.map((plan) => {
            const isFree = plan.tier === 'FREE';
            const isLegacyPlus = plan.tier === 'PLUS';

            return (
              <div
                key={plan.id || plan.code}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[#DAD6CE] bg-[#FAF8F4] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-[#5B6170]">
                      {plan.code} · v{plan.version}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={plan.isActive ? 'success' : 'neutral'}>
                        {plan.isActive ? t('common_active') : t('common_inactive')}
                      </Badge>
                      {isFree && <Badge variant="primary">{t('plans_free_locked_badge')}</Badge>}
                      {isLegacyPlus && (
                        <Badge variant="warning">{t('plans_plus_legacy_badge')}</Badge>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-2 text-lg font-extrabold text-[#1C1F26]">{plan.name}</h3>
                  <p className="mt-1 text-2xl font-black text-[#0E7C6B]">
                    {formatCurrencyVnd(plan.priceVnd)}
                    <span className="ml-1 text-xs font-semibold text-[#5B6170]">
                      / {plan.billingCycleDays}d
                    </span>
                  </p>

                  <div className="mt-3 space-y-1.5 rounded-2xl bg-white p-3 text-xs font-semibold text-[#5B6170]">
                    <div className="flex items-center justify-between">
                      <span>{t('plans_benefit_max_recipients')}</span>
                      <span className="font-extrabold text-[#1C1F26]">
                        {plan.benefits.maxRecipients}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t('plans_benefit_daily_spins')}</span>
                      <span className="font-extrabold text-[#1C1F26]">
                        {plan.benefits.dailyFreeSpins}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t('plans_benefit_bonus_coins')}</span>
                      <CoinBadge amount={plan.benefits.bonusCoins} size="sm" />
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] font-medium text-[#5B6170]">
                    {formatDateTimeVi(plan.updatedAt)}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[#E2DED6] pt-3">
                  {isFree && (
                    <Button variant="outline" size="sm" disabled>
                      {t('plans_free_locked_btn')}
                    </Button>
                  )}

                  {isLegacyPlus && plan.isActive && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        void dispatch(
                          deactivateAdminLegacyPlan({
                            id: plan.id,
                            expectedVersion: plan.version,
                          }),
                        );
                      }}
                    >
                      {t('plans_deactivate_legacy_btn')}
                    </Button>
                  )}

                  {!isFree && !isLegacyPlus && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<AppIcon name="edit" size={14} />}
                      onClick={() => {
                        dispatch(clearAdminModuleErrors());
                        setEditingPlan(plan);
                        setModalOpen(true);
                      }}
                    >
                      {t('common_edit')}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {modalOpen && (
        <ProPlanFormModal
          key={editingPlan ? `pro-${editingPlan.id}-${editingPlan.version}` : 'pro-new'}
          isOpen={modalOpen}
          editingPlan={editingPlan}
          isSubmitting={plansState.mutationStatus === 'loading'}
          mutationError={plansState.mutationError}
          onClose={() => {
            setModalOpen(false);
          }}
          onSubmit={(input) => {
            void handlePlanSubmit(input);
          }}
        />
      )}
    </AdminBillingShell>
  );
};
