'use client';

/**
 * MỤC 2 — Màn hình Quản lý Gói đăng ký (`/admin/subscription-plans`):
 * - Cho phép chỉnh sửa thông tin & quyền lợi của gói mặc định `FREE` (giữ `priceVnd = 0`, `trialDays = 0` và khóa nút tắt `isActive = true`).
 * - Gắn nhãn lịch sử cho `PLUS_MONTHLY` (chỉ cho tắt nếu còn bật, không cho sửa).
 * - Biểu mẫu Tạo / Chỉnh sửa gói Pro khóa cứng `tier = 'PRO'` và chu kỳ `30` hoặc `365` ngày.
 */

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
}) => (
  <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4">
    <p className="mb-2.5 text-xs font-extrabold text-[#23272D]">{props.heading}</p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <label
          htmlFor="pro-benefit-recipients"
          className="mb-1 block text-xs font-semibold text-[#7D828A]"
        >
          Số hồ sơ người nhận tối đa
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
          className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label
          htmlFor="pro-benefit-spins"
          className="mb-1 block text-xs font-semibold text-[#7D828A]"
        >
          Lượt quay miễn phí/ngày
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
          className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label
          htmlFor="pro-benefit-coins"
          className="mb-1 block text-xs font-semibold text-[#7D828A]"
        >
          Xu thưởng tặng kèm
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
          className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>
    </div>
  </div>
);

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
        setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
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
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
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
  const modalTitle = isEditingFree ? 'Chỉnh sửa gói Miễn phí' : 'Chỉnh sửa gói đăng ký Pro';
  const modalSubtitle = `Gói ${plan.code} · Khóa lạc quan v${plan.version}`;

  return (
    <Modal isOpen size="lg" onClose={props.onClose} title={modalTitle} subtitle={modalSubtitle}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title="Thao tác không thành công"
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
                className="mb-1 block text-xs font-bold text-[#23272D]"
              >
                Phân hạng gói
              </label>
              <input
                id="free-plan-tier"
                type="text"
                readOnly
                disabled
                value="Miễn phí"
                className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-[#F3EFE6] px-3 text-sm font-bold text-[#7D828A]"
              />
              <p className="mt-1 text-[11px] font-medium text-[#7D828A]">
                Giữ cố định hạng Miễn phí cho gói mặc định.
              </p>
            </div>

            <div>
              <label
                htmlFor="pro-plan-name"
                className="mb-1 block text-xs font-bold text-[#23272D]"
              >
                Tên hiển thị gói *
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
                className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D]"
              />
            </div>

            <div>
              <label
                htmlFor="free-plan-cycle-days"
                className="mb-1 block text-xs font-bold text-[#23272D]"
              >
                Chu kỳ ngày (1–3650) *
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
                className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#23272D]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pro-plan-code"
                className="mb-1 block text-xs font-bold text-[#23272D]"
              >
                Chu kỳ gói *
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
                className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#23272D] disabled:bg-[#F3EFE6]"
              >
                <option value="PRO_MONTHLY">Gói Pro theo tháng (30 ngày)</option>
                <option value="PRO_YEARLY">Gói Pro theo năm (365 ngày)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pro-plan-name"
                className="mb-1 block text-xs font-bold text-[#23272D]"
              >
                Tên hiển thị gói *
              </label>
              <input
                id="pro-plan-name"
                type="text"
                value={draft.name}
                onChange={(e) => {
                  patchDraft({ name: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="pro-plan-price" className="mb-1 block text-xs font-bold text-[#23272D]">
              Giá bán (VND) *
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
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#23272D] disabled:bg-[#F3EFE6] disabled:text-[#7D828A]"
            />
            {isEditingFree && (
              <p className="mt-1 text-[11px] font-medium text-[#7D828A]">
                Gói mặc định bắt buộc mức giá 0đ.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="pro-plan-trial" className="mb-1 block text-xs font-bold text-[#23272D]">
              Số ngày dùng thử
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
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D] disabled:bg-[#F3EFE6] disabled:text-[#7D828A]"
            />
            {isEditingFree && (
              <p className="mt-1 text-[11px] font-medium text-[#7D828A]">
                Không áp dụng dùng thử cho gói miễn phí.
              </p>
            )}
          </div>
        </div>

        <PlanBenefitsFields
          heading={isEditingFree ? 'Quyền lợi gói Miễn phí' : 'Quyền lợi gói đăng ký Pro'}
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
          <label htmlFor="pro-plan-desc" className="mb-1 block text-xs font-bold text-[#23272D]">
            Mô tả
          </label>
          <textarea
            id="pro-plan-desc"
            rows={2}
            maxLength={isEditingFree ? 1000 : 500}
            value={draft.description}
            onChange={(e) => {
              patchDraft({ description: e.target.value });
            }}
            className="w-full rounded-xl border border-[#ECE6DA] bg-white p-3 text-sm text-[#23272D]"
          />
        </div>

        <label
          className={`flex items-center gap-2 text-xs font-bold ${
            isEditingFree ? 'text-[#7D828A]' : 'cursor-pointer text-[#23272D]'
          }`}
        >
          <input
            type="checkbox"
            disabled={isEditingFree}
            checked={isEditingFree ? true : draft.isActive}
            onChange={(e) => {
              patchDraft({ isActive: e.target.checked });
            }}
            className="h-4 w-4 accent-[#EF6B5B]"
          />
          <span>
            {isEditingFree
              ? 'Gói mặc định luôn mở cho người dùng (không thể tắt)'
              : 'Mở bán cho người dùng'}
          </span>
        </label>

        <div>
          <label htmlFor="pro-plan-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            Lý do thay đổi (nhật ký kiểm toán)
          </label>
          <input
            id="pro-plan-reason"
            type="text"
            value={draft.reason}
            onChange={(e) => {
              patchDraft({ reason: e.target.value });
            }}
            placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={props.isSubmitting}>
            Lưu thay đổi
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
    <AdminBillingShell title="Quản lý gói đăng ký Pro">
      <Toast
        isOpen={lastUpdatedPlanName !== null}
        variant="success"
        title="Cập nhật gói đăng ký thành công"
        message={`Đã lưu cấu hình mới cho ${lastUpdatedPlanName ?? ''} và đồng bộ phiên bản mới nhất.`}
        onClose={() => {
          setLastUpdatedPlanName(null);
        }}
      />
      <Toast
        isOpen={Boolean(plansState.error)}
        variant="error"
        title="Thao tác không thành công"
        message={plansState.error ?? ''}
        actionLabel="Tải lại"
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
                placeholder="Tìm theo mã gói hoặc tên gói..."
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
              <option value="ALL">Tất cả phân hạng</option>
              <option value="PRO">Gói Pro</option>
              <option value="FREE">Miễn phí</option>
            </select>

            <label className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-3.5 text-xs font-bold text-[#23272D] transition-colors hover:bg-[#FCF9F2] sm:w-auto">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => {
                  setIncludeInactive(e.target.checked);
                }}
                className="h-4 w-4 accent-[#EF6B5B]"
              />
              <span>Hiện cả gói đang tắt</span>
            </label>
          </div>
        }
      >
        {plansState.status !== 'loading' && visiblePlans.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={92}
              title="Không tìm thấy gói đăng ký"
              description="Chưa có gói cước nào khớp với bộ lọc hiện tại."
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
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-3xl border border-[#ECE6DA] bg-[#FCF9F2] p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#7D828A]">
                        {plan.code} · v{plan.version}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={plan.isActive ? 'success' : 'neutral'}>
                          {plan.isActive ? 'Đang mở' : 'Ngừng mở'}
                        </Badge>
                        {isFree && <Badge variant="primary">Mặc định Miễn phí</Badge>}
                        {isLegacyPlus && <Badge variant="warning">Gói lịch sử Plus</Badge>}
                      </div>
                    </div>

                    <h3 className="mt-2 text-lg font-extrabold text-[#23272D]">{plan.name}</h3>
                    <p className="mt-1 text-2xl font-black text-[#EF6B5B] tabular-nums">
                      {formatCurrencyVnd(plan.priceVnd)}
                      <span className="ml-1 text-xs font-semibold text-[#7D828A]">
                        / {`${plan.billingCycleDays} ngày`}
                      </span>
                    </p>

                    <div className="mt-3 space-y-1.5 rounded-2xl bg-white p-3 text-xs font-semibold text-[#7D828A]">
                      <div className="flex items-center justify-between">
                        <span>Số hồ sơ người nhận tối đa</span>
                        <span className="font-extrabold text-[#23272D]">
                          {plan.benefits.maxRecipients}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Lượt quay miễn phí/ngày</span>
                        <span className="font-extrabold text-[#23272D]">
                          {plan.benefits.dailyFreeSpins}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Xu thưởng tặng kèm</span>
                        <CoinBadge amount={plan.benefits.bonusCoins} size="sm" />
                      </div>
                    </div>

                    <p className="mt-2 text-[11px] font-medium text-[#7D828A]">
                      {formatDateTimeVi(plan.updatedAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[#ECE6DA] pt-3">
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
                        Tắt gói lịch sử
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
                        Chỉnh sửa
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
