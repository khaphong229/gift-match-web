'use client';

/**
 * MỤC 2 — Màn hình Quản lý Gói đăng ký (`/admin/subscription-plans`):
 * - Cho phép chỉnh sửa thông tin & quyền lợi của gói mặc định `FREE` (giữ `priceVnd = 0`, `trialDays = 0` và khóa nút tắt `isActive = true`).
 * - Chỉ hiển thị và quản lý các gói hiện hành `FREE` và `PRO` (ẩn hoàn toàn gói `PLUS` cũ).
 * - Biểu mẫu Chỉnh sửa gói Pro khóa cứng `tier = 'PRO'` và chu kỳ `30` hoặc `365` ngày.
 */

import { useEffect, useState } from 'react';
import {
  ADMIN_INPUT_CLASS,
  AdminDataCard,
  AdminFormField,
  AdminFormSection,
  AdminSearchInput,
  AdminToolbar,
} from '@/components/admin';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  Card,
  Chip,
  CoinBadge,
  EmptyState,
  InlineAlert,
  Modal,
  Select,
  toast,
} from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import {
  clearAdminListErrors,
  clearAdminModuleErrors,
  fetchAdminSubscriptionPlans,
  updateAdminProPlan,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminSubscriptionPlanItemDto,
  AdminUpdateSubscriptionPlanInput,
} from '@/features/admin-billing/types/adminM09.types';
import {
  parseFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  AdminFreeSubscriptionPlanValidation,
  AdminProSubscriptionPlanValidation,
} from '@/validations/AdminBillingValidation';

const PLAN_FORM_ID = 'admin-subscription-plan-form';

const TIER_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Tất cả phân hạng' },
  { value: 'PRO', label: 'Gói Pro' },
  { value: 'FREE', label: 'Miễn phí' },
];

const PRO_CYCLE_OPTIONS = [
  { value: 'PRO_MONTHLY', label: 'Gói Pro theo tháng (30 ngày)' },
  { value: 'PRO_YEARLY', label: 'Gói Pro theo năm (365 ngày)' },
];

/**
 * Renders the plan numeric benefits fieldset (`maxRecipients`, `dailyFreeSpins`, `bonusCoins`).
 *
 * @param props - Heading label, controlled string values, and setters for the three plan benefits.
 * @returns Benefits form section.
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
  <AdminFormSection title={props.heading}>
    <AdminFormField id="pro-benefit-recipients" label="Số hồ sơ người nhận tối đa">
      <input
        id="pro-benefit-recipients"
        type="number"
        min={props.minRecipients}
        max={props.maxRecipientsLimit}
        value={props.maxRecipients}
        onChange={(e) => {
          props.onChangeMaxRecipients(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>

    <AdminFormField id="pro-benefit-spins" label="Lượt quay miễn phí/ngày">
      <input
        id="pro-benefit-spins"
        type="number"
        min={0}
        max={1000}
        value={props.dailyFreeSpins}
        onChange={(e) => {
          props.onChangeDailyFreeSpins(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>

    <AdminFormField id="pro-benefit-coins" label="Xu thưởng tặng kèm" className="sm:col-span-2">
      <input
        id="pro-benefit-coins"
        type="number"
        min={0}
        max={1_000_000}
        value={props.bonusCoins}
        onChange={(e) => {
          props.onChangeBonusCoins(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>
  </AdminFormSection>
);

/**
 * Resolves initial Pro plan code from an editing plan.
 *
 * @param plan - Target editing plan DTO.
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
    <Modal
      isOpen
      size="lg"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={PLAN_FORM_ID}
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
          >
            Lưu thay đổi
          </Button>
        </div>
      }
    >
      <form id={PLAN_FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {alertMessage && (
          <InlineAlert
            variant="error"
            title="Thao tác không thành công"
            message={alertMessage}
            onClose={() => {
              setValidationError(null);
              props.onDismissError?.();
            }}
          />
        )}

        <AdminFormSection title="Thông tin gói cước">
          {isEditingFree ? (
            <>
              <AdminFormField
                id="free-plan-tier"
                label="Phân hạng gói"
                hint="Giữ cố định hạng Miễn phí cho gói mặc định."
              >
                <input
                  id="free-plan-tier"
                  type="text"
                  readOnly
                  disabled
                  value="Miễn phí"
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminFormField>

              <AdminFormField id="pro-plan-name" label="Tên hiển thị gói" required>
                <input
                  id="pro-plan-name"
                  type="text"
                  minLength={3}
                  maxLength={100}
                  value={draft.name}
                  onChange={(e) => {
                    patchDraft({ name: e.target.value });
                  }}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminFormField>

              <AdminFormField
                id="free-plan-cycle-days"
                label="Chu kỳ ngày (1–3650)"
                required
                className="sm:col-span-2"
              >
                <input
                  id="free-plan-cycle-days"
                  type="number"
                  min={1}
                  max={3650}
                  value={draft.billingCycleDays}
                  onChange={(e) => {
                    patchDraft({ billingCycleDays: e.target.value });
                  }}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminFormField>
            </>
          ) : (
            <>
              <AdminFormField id="pro-plan-code" label="Chu kỳ gói" required>
                <Select
                  id="pro-plan-code"
                  fullWidth
                  disabled
                  value={draft.code}
                  options={PRO_CYCLE_OPTIONS}
                  onChange={(value) => {
                    patchDraft({
                      code: value === 'PRO_YEARLY' ? 'PRO_YEARLY' : 'PRO_MONTHLY',
                    });
                  }}
                />
              </AdminFormField>

              <AdminFormField id="pro-plan-name" label="Tên hiển thị gói" required>
                <input
                  id="pro-plan-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => {
                    patchDraft({ name: e.target.value });
                  }}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminFormField>
            </>
          )}

          <AdminFormField
            id="pro-plan-price"
            label="Giá bán (VND)"
            required
            hint={isEditingFree ? 'Gói mặc định bắt buộc mức giá 0đ.' : undefined}
          >
            <input
              id="pro-plan-price"
              type="number"
              min={isEditingFree ? 0 : 1}
              disabled={isEditingFree}
              value={isEditingFree ? '0' : draft.priceVnd}
              onChange={(e) => {
                patchDraft({ priceVnd: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField
            id="pro-plan-trial"
            label="Số ngày dùng thử"
            hint={isEditingFree ? 'Không áp dụng dùng thử cho gói miễn phí.' : undefined}
          >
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
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>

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

        <AdminFormSection title="Mô tả & kiểm toán">
          <AdminFormField id="pro-plan-desc" label="Mô tả" className="sm:col-span-2">
            <textarea
              id="pro-plan-desc"
              rows={2}
              maxLength={isEditingFree ? 1000 : 500}
              value={draft.description}
              onChange={(e) => {
                patchDraft({ description: e.target.value });
              }}
              className={`${ADMIN_INPUT_CLASS} h-auto py-2.5`}
            />
          </AdminFormField>

          <label
            className={`flex items-center gap-2 text-xs font-semibold sm:col-span-2 ${
              isEditingFree ? 'text-gm-ink-muted' : 'cursor-pointer text-gm-ink'
            }`}
          >
            <input
              type="checkbox"
              disabled={isEditingFree}
              checked={isEditingFree ? true : draft.isActive}
              onChange={(e) => {
                patchDraft({ isActive: e.target.checked });
              }}
              className="h-4 w-4 accent-gm-primary"
            />
            <span>
              {isEditingFree
                ? 'Gói mặc định luôn mở cho người dùng (không thể tắt)'
                : 'Mở bán cho người dùng'}
            </span>
          </label>

          <AdminFormField
            id="pro-plan-reason"
            label="Lý do thay đổi (nhật ký kiểm toán)"
            className="sm:col-span-2"
          >
            <input
              id="pro-plan-reason"
              type="text"
              value={draft.reason}
              onChange={(e) => {
                patchDraft({ reason: e.target.value });
              }}
              placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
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
  const debouncedSearch = useDebouncedValue(search, 300);
  const [tierFilter, setTierFilter] = useState<'ALL' | 'FREE' | 'PRO'>('ALL');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminSubscriptionPlanItemDto | null>(null);

  const nonPlusPlans = plansState.items.filter(
    (plan) => plan.tier !== 'PLUS' && !plan.code.toUpperCase().startsWith('PLUS'),
  );
  const visiblePlans = includeInactive
    ? nonPlusPlans
    : nonPlusPlans.filter((plan) => plan.isActive);

  useEffect(() => {
    void dispatch(
      fetchAdminSubscriptionPlans({
        includeInactive,
        tier: tierFilter === 'ALL' ? undefined : tierFilter,
        search: trimToUndefined(debouncedSearch),
      }),
    );
  }, [debouncedSearch, dispatch, includeInactive, tierFilter]);

  const handleUpdateSubmit = async (input: AdminUpdateSubscriptionPlanInput) => {
    const res = await dispatch(updateAdminProPlan(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setEditingPlan(null);
      toast.success('Cập nhật gói đăng ký thành công', {
        message: `Đã lưu cấu hình mới cho ${input.name} và đồng bộ phiên bản mới nhất.`,
      });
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

  const isLoading = plansState.status === 'loading';

  return (
    <AdminBillingShell title="Quản lý gói đăng ký Pro">
      {plansState.error && (
        <InlineAlert
          variant="error"
          title="Thao tác không thành công"
          message={plansState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminSubscriptionPlans({ includeInactive }));
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar
            trailing={
              <Chip
                isSelected={includeInactive}
                onClick={() => {
                  setIncludeInactive((prev) => !prev);
                }}
              >
                Hiện cả gói đang tắt
              </Chip>
            }
          >
            <AdminSearchInput
              value={search}
              onChange={setSearch}
              placeholder="Tìm theo mã gói hoặc tên gói..."
            />
            <Select
              label="Phân hạng"
              value={tierFilter}
              options={TIER_FILTER_OPTIONS}
              onChange={(value) => {
                setTierFilter(value === 'FREE' || value === 'PRO' ? value : 'ALL');
              }}
            />
          </AdminToolbar>
        }
      >
        {isLoading && visiblePlans.length === 0 && (
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={`plan-skeleton-${item}`}
                className="h-64 animate-pulse rounded-gm-card border border-gm-outline bg-gm-canvas"
              />
            ))}
          </div>
        )}

        {!isLoading && visiblePlans.length === 0 && (
          <div className="p-5 sm:p-6">
            <EmptyState
              mascotVariant="empty"
              mascotSize={92}
              title="Không tìm thấy gói đăng ký"
              description="Chưa có gói cước nào khớp với bộ lọc hiện tại."
              className="border-none shadow-none"
            />
          </div>
        )}

        {visiblePlans.length > 0 && (
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2 lg:grid-cols-3">
            {visiblePlans.map((plan) => {
              const isFree = plan.code === 'FREE' || plan.tier === 'FREE';

              return (
                <Card
                  key={plan.id || plan.code}
                  variant="muted"
                  radius="lg"
                  padding="md"
                  className="flex min-w-0 flex-col justify-between gap-4 bg-gm-canvas"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-gm-ink-muted">
                        {plan.code} · v{plan.version}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={plan.isActive ? 'success' : 'neutral'}>
                          {plan.isActive ? 'Đang mở' : 'Ngừng mở'}
                        </Badge>
                        {isFree && <Badge variant="primary">Mặc định Miễn phí</Badge>}
                      </div>
                    </div>

                    <h3 className="mt-2 text-lg font-semibold text-gm-ink">{plan.name}</h3>
                    <p className="mt-1 text-2xl font-semibold text-gm-primary tabular-nums">
                      {formatCurrencyVnd(plan.priceVnd)}
                      <span className="ml-1 text-xs font-medium text-gm-ink-muted">
                        / {`${plan.billingCycleDays} ngày`}
                      </span>
                    </p>

                    <div className="mt-3 space-y-1.5 rounded-gm-tile bg-gm-surface p-3 text-xs font-medium text-gm-ink-muted">
                      <div className="flex items-center justify-between">
                        <span>Số hồ sơ người nhận tối đa</span>
                        <span className="font-semibold text-gm-ink">
                          {plan.benefits.maxRecipients}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Lượt quay miễn phí/ngày</span>
                        <span className="font-semibold text-gm-ink">
                          {plan.benefits.dailyFreeSpins}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Xu thưởng tặng kèm</span>
                        <CoinBadge amount={plan.benefits.bonusCoins} size="sm" />
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-gm-ink-muted">
                      {formatDateTimeVi(plan.updatedAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-gm-outline pt-3">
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
                  </div>
                </Card>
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
