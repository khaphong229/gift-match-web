'use client';

/**
 * MỤC 2 — Màn hình Quản lý Gói đăng ký (`/admin/subscription-plans`):
 * - Cho phép chỉnh sửa thông tin & quyền lợi của gói mặc định `FREE` (giữ `priceVnd = 0`, `trialDays = 0` và khóa nút tắt `isActive = true`).
 * - Gắn nhãn lịch sử cho `PLUS_MONTHLY` (chỉ cho tắt nếu còn bật, không cho sửa).
 * - Biểu mẫu Tạo / Chỉnh sửa gói Pro khóa cứng `tier = 'PRO'` và chu kỳ `30` hoặc `365` ngày.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, Modal, SearchInput, Toast } from '@/components/ui';
import {
  clearAdminListErrors,
  clearAdminModuleErrors,
  deactivateAdminLegacyPlan,
  fetchAdminSubscriptionPlans,
  updateAdminProPlan,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminSubscriptionPlanItemDto,
  AdminUpdateSubscriptionPlanInput,
} from '@/features/admin-billing/types/adminM09.types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  AdminFreeSubscriptionPlanValidation,
  AdminProSubscriptionPlanValidation,
} from '@/validations/AdminBillingValidation';
import { parseFormInt, trimToNull, trimToUndefined } from '../utils/adminFormParsers';
import { AdminBillingShell } from './shared/AdminBillingShell';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_SEARCH_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_WRAP_CLASS,
  ADMIN_FILTER_SELECT_CLASS,
  AdminDataCard,
  AdminTableStateBox,
} from './shared/AdminTableLayout';

/**
 * Renders the plan numeric benefits fieldset (`maxRecipients`, `dailyFreeSpins`, `bonusCoins`).
 *
 * @param props - Heading label, controlled string values, and setters for the three plan benefits.
 * @returns Benefits fieldset card.
 */
const PlanBenefitsFields = (props: {
  heading: string;
  minRecipients: number;
  maxRecipientsLimit: number;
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
      <p className="mb-2.5 text-xs font-extrabold text-[#1C1F26]">{props.heading}</p>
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
            min={props.minRecipients}
            max={props.maxRecipientsLimit}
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
            max={1000}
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
            max={1_000_000}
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
const resolveInitialProCode = (plan: AdminSubscriptionPlanItemDto): 'PRO_MONTHLY' | 'PRO_YEARLY' =>
  plan.code === 'PRO_YEARLY' || plan.billingCycleDays === 365 ? 'PRO_YEARLY' : 'PRO_MONTHLY';

type ProPlanFormDraft = {
  code: 'PRO_MONTHLY' | 'PRO_YEARLY';
  name: string;
  description: string;
  priceVnd: string;
  billingCycleDays: string;
  trialDays: string;
  isActive: boolean;
  maxRecipients: string;
  dailyFreeSpins: string;
  bonusCoins: string;
  reason: string;
};

/**
 * Creates the initial controlled draft state for `SubscriptionPlanFormModal`.
 *
 * @param plan - Target editing plan DTO.
 * @returns Initial form draft values.
 */
const createInitialProPlanDraft = (plan: AdminSubscriptionPlanItemDto): ProPlanFormDraft => ({
  code: resolveInitialProCode(plan),
  name: plan.name,
  description: plan.description ?? '',
  priceVnd: String(plan.priceVnd),
  billingCycleDays: String(plan.billingCycleDays > 0 ? plan.billingCycleDays : 30),
  trialDays: String(plan.trialDays),
  isActive: plan.isActive,
  maxRecipients: String(plan.benefits.maxRecipients),
  dailyFreeSpins: String(plan.benefits.dailyFreeSpins),
  bonusCoins: String(plan.benefits.bonusCoins),
  reason: '',
});

/**
 * Renders the Edit Free or Pro Subscription Plan modal.
 * When editing `FREE`, keeps `tier = 'FREE'`, `priceVnd = 0`, `trialDays = 0`, and `isActive = true`
 * locked with helper notes while allowing `name`, `description`, `billingCycleDays` (`1..3650`),
 * `benefits`, and `reason` updates.
 *
 * @param props - Editing plan, loading/error states, and update callback.
 * @returns Subscription plan editor modal.
 */
const SubscriptionPlanFormModal = (props: {
  editingPlan: AdminSubscriptionPlanItemDto;
  isSubmitting: boolean;
  mutationError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmitUpdate: (input: AdminUpdateSubscriptionPlanInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const plan = props.editingPlan;
  const isEditingFree = plan.code === 'FREE' || plan.tier === 'FREE';

  const [draft, setDraft] = useState<ProPlanFormDraft>(() => createInitialProPlanDraft(plan));
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<ProPlanFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsedBenefits = {
      maxRecipients: parseFormInt(draft.maxRecipients, 0),
      dailyFreeSpins: parseFormInt(draft.dailyFreeSpins, 0),
      bonusCoins: parseFormInt(draft.bonusCoins, 0),
    };

    if (isEditingFree) {
      const freeParsed = AdminFreeSubscriptionPlanValidation.safeParse({
        expectedVersion: plan.version,
        code: plan.code,
        tier: 'FREE',
        name: draft.name.trim(),
        description: trimToNull(draft.description),
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: parseFormInt(draft.billingCycleDays, 0),
        trialDays: 0,
        isActive: true,
        benefits: parsedBenefits,
        reason: trimToUndefined(draft.reason),
      });

      if (!freeParsed.success) {
        const [issue] = freeParsed.error.issues;
        setValidationError(issue?.message ?? t('form_validation_failed'));
        return;
      }

      props.onSubmitUpdate({
        id: plan.id,
        expectedVersion: freeParsed.data.expectedVersion,
        code: freeParsed.data.code,
        tier: 'FREE',
        name: freeParsed.data.name,
        description: freeParsed.data.description,
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: freeParsed.data.billingCycleDays,
        trialDays: 0,
        isActive: true,
        benefits: freeParsed.data.benefits,
        reason: freeParsed.data.reason,
      });
      return;
    }

    const parsed = AdminProSubscriptionPlanValidation.safeParse({
      expectedVersion: plan.version,
      code: draft.code,
      tier: 'PRO',
      name: draft.name.trim(),
      description: trimToNull(draft.description),
      priceVnd: parseFormInt(draft.priceVnd, 0),
      billingCycleDays: draft.code === 'PRO_YEARLY' ? 365 : 30,
      trialDays: parseFormInt(draft.trialDays, 0),
      isActive: draft.isActive,
      benefits: parsedBenefits,
      reason: trimToUndefined(draft.reason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmitUpdate({
      id: plan.id,
      expectedVersion: plan.version,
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
  const modalTitle = isEditingFree ? t('plans_edit_free_modal_title') : t('plans_edit_modal_title');
  const modalSubtitle = t('plans_edit_modal_subtitle', { code: plan.code, version: plan.version });

  return (
    <Modal isOpen size="lg" onClose={props.onClose} title={modalTitle} subtitle={modalSubtitle}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        {isEditingFree ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="free-plan-tier"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('plans_field_tier')}
              </label>
              <input
                id="free-plan-tier"
                type="text"
                readOnly
                disabled
                value={t('plans_tier_free')}
                className="h-10.5 w-full rounded-xl border border-[#E2DED6] bg-[#EFECE6] px-3 text-sm font-bold text-[#5B6170]"
              />
              <p className="mt-1 text-[11px] font-medium text-[#5B6170]">
                {t('plans_free_tier_locked_hint')}
              </p>
            </div>

            <div>
              <label
                htmlFor="pro-plan-name"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('plans_field_name')} *
              </label>
              <input
                id="pro-plan-name"
                type="text"
                minLength={3}
                maxLength={100}
                value={draft.name}
                onChange={(e) => {
                  patchDraft({ name: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
              />
            </div>

            <div>
              <label
                htmlFor="free-plan-cycle-days"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('plans_field_cycle_days')} *
              </label>
              <input
                id="free-plan-cycle-days"
                type="number"
                min={1}
                max={3650}
                value={draft.billingCycleDays}
                onChange={(e) => {
                  patchDraft({ billingCycleDays: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pro-plan-code"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('plans_field_cycle')} *
              </label>
              <select
                id="pro-plan-code"
                disabled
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
              <label
                htmlFor="pro-plan-name"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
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
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="pro-plan-price" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('plans_field_price_vnd')} *
            </label>
            <input
              id="pro-plan-price"
              type="number"
              min={isEditingFree ? 0 : 1}
              disabled={isEditingFree}
              value={isEditingFree ? '0' : draft.priceVnd}
              onChange={(e) => {
                patchDraft({ priceVnd: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26] disabled:bg-[#EFECE6] disabled:text-[#5B6170]"
            />
            {isEditingFree && (
              <p className="mt-1 text-[11px] font-medium text-[#5B6170]">
                {t('plans_free_price_locked_hint')}
              </p>
            )}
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
              disabled={isEditingFree}
              value={isEditingFree ? '0' : draft.trialDays}
              onChange={(e) => {
                patchDraft({ trialDays: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26] disabled:bg-[#EFECE6] disabled:text-[#5B6170]"
            />
            {isEditingFree && (
              <p className="mt-1 text-[11px] font-medium text-[#5B6170]">
                {t('plans_free_trial_locked_hint')}
              </p>
            )}
          </div>
        </div>

        <PlanBenefitsFields
          heading={isEditingFree ? t('plans_free_benefits_heading') : t('plans_benefits_heading')}
          minRecipients={isEditingFree ? 1 : 0}
          maxRecipientsLimit={isEditingFree ? 10_000 : 100_000}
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
            maxLength={isEditingFree ? 1000 : 500}
            value={draft.description}
            onChange={(e) => {
              patchDraft({ description: e.target.value });
            }}
            className="w-full rounded-xl border border-[#C9C5BD] bg-white p-3 text-sm text-[#1C1F26]"
          />
        </div>

        <label
          className={`flex items-center gap-2 text-xs font-bold ${
            isEditingFree ? 'text-[#5B6170]' : 'cursor-pointer text-[#1C1F26]'
          }`}
        >
          <input
            type="checkbox"
            disabled={isEditingFree}
            checked={isEditingFree ? true : draft.isActive}
            onChange={(e) => {
              patchDraft({ isActive: e.target.checked });
            }}
            className="h-4 w-4 accent-[#0E7C6B]"
          />
          <span>
            {isEditingFree ? t('plans_free_always_active_label') : t('plans_field_is_active')}
          </span>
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
  const [includeInactive, setIncludeInactive] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminSubscriptionPlanItemDto | null>(null);
  const [lastUpdatedPlanName, setLastUpdatedPlanName] = useState<string | null>(null);

  const visiblePlans = includeInactive
    ? plansState.items
    : plansState.items.filter((plan) => plan.isActive);

  useEffect(() => {
    void dispatch(
      fetchAdminSubscriptionPlans({
        includeInactive,
        tier: tierFilter === 'ALL' ? undefined : tierFilter,
      }),
    );
  }, [dispatch, includeInactive, tierFilter]);

  const handleUpdateSubmit = async (input: AdminUpdateSubscriptionPlanInput) => {
    const res = await dispatch(updateAdminProPlan(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setEditingPlan(null);
      setLastUpdatedPlanName(input.name);
      void dispatch(
        fetchAdminSubscriptionPlans({
          includeInactive,
          tier: tierFilter === 'ALL' ? undefined : tierFilter,
          search: trimToUndefined(search),
        }),
      );
      return;
    }
    if (
      updateAdminProPlan.rejected.match(res) &&
      (res.payload?.status === 409 ||
        res.payload?.errorCode === 'SUBSCRIPTION_PLAN_VERSION_CONFLICT')
    ) {
      setEditingPlan(null);
      void dispatch(
        fetchAdminSubscriptionPlans({
          includeInactive,
          tier: tierFilter === 'ALL' ? undefined : tierFilter,
          search: trimToUndefined(search),
        }),
      );
    }
  };

  return (
    <AdminBillingShell title={t('plans_page_title')}>
      <Toast
        isOpen={lastUpdatedPlanName !== null}
        variant="success"
        title={t('plans_update_success_title')}
        message={t('plans_update_success_desc', { name: lastUpdatedPlanName ?? '' })}
        onClose={() => {
          setLastUpdatedPlanName(null);
        }}
      />
      <Toast
        isOpen={Boolean(plansState.error)}
        variant="error"
        title={t('common_error_title')}
        message={plansState.error ?? ''}
        actionLabel={t('common_retry')}
        onActionClick={() => {
          void dispatch(fetchAdminSubscriptionPlans({ includeInactive }));
        }}
        onClose={() => {
          dispatch(clearAdminListErrors());
        }}
      />

      <AdminDataCard
        toolbar={
          <div className={ADMIN_FILTER_BAR_CLASS}>
            <div className={ADMIN_FILTER_SEARCH_WRAP_CLASS}>
              <SearchInput
                value={search}
                placeholder={t('plans_search_placeholder')}
                inputClassName={ADMIN_FILTER_SEARCH_INPUT_CLASS}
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

            <select
              value={tierFilter}
              onChange={(e) => {
                const v = e.target.value;
                setTierFilter(v === 'FREE' || v === 'PRO' ? v : 'ALL');
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="ALL">{t('plans_filter_tier_all')}</option>
              <option value="PRO">{t('plans_tier_pro')}</option>
              <option value="FREE">{t('plans_tier_free')}</option>
            </select>

            <label className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-full border border-[#DAD6CE] bg-white px-3.5 text-xs font-bold text-[#1C1F26] transition-colors hover:bg-[#FAF8F4] sm:w-auto">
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
        }
      >
        {plansState.status !== 'loading' && visiblePlans.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={92}
              title={t('plans_empty_title')}
              description={t('plans_empty_desc')}
            />
          </AdminTableStateBox>
        )}

        {visiblePlans.length > 0 && (
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visiblePlans.map((plan) => {
              const isFree = plan.code === 'FREE' || plan.tier === 'FREE';
              const isLegacyPlus = plan.tier === 'PLUS';

              return (
                <div
                  key={plan.id || plan.code}
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-3xl border border-[#DAD6CE] bg-[#FAF8F4] p-5"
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
                        / {t('plans_cycle_days_unit', { days: plan.billingCycleDays })}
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

                    {!isLegacyPlus && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<AppIcon name="edit" size={14} />}
                        onClick={() => {
                          dispatch(clearAdminModuleErrors());
                          setEditingPlan(plan);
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
        )}
      </AdminDataCard>

      {editingPlan && (
        <SubscriptionPlanFormModal
          key={`plan-${editingPlan.id}-${editingPlan.version}`}
          editingPlan={editingPlan}
          isSubmitting={plansState.mutationStatus === 'loading'}
          mutationError={plansState.mutationError}
          onClose={() => {
            setEditingPlan(null);
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onSubmitUpdate={(input) => {
            void handleUpdateSubmit(input);
          }}
        />
      )}
    </AdminBillingShell>
  );
};
