'use client';

/**
 * RecipientForm — Trang thêm / sửa người nhận quà (Figma: U05 · Thêm người nhận).
 *
 * Validate bằng `validateRecipientForm` khi submit.
 * - Thêm mới: tạo hồ sơ qua thunk `createRecipient`, có ngày sinh thì tạo thêm sự kiện sinh nhật.
 * - Sửa: điền sẵn dữ liệu hồ sơ và cập nhật qua thunk `updateRecipient`.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  BackButton,
  Button,
  Card,
  Chip,
  DatePicker,
  InlineAlert,
  TextField,
  toast,
} from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { fetchMySubscription } from '@/features/billing/slices/billingSlice';
import { createEventThunk } from '@/features/calendar/slices/calendarSlice';
import type { CalendarType } from '@/features/calendar/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { validateRecipientForm } from '@/validations/RecipientValidation';
import type { RecipientFormValues } from '@/validations/RecipientValidation';
import { useRecipientQuota } from '../hooks/useRecipientQuota';
import { createRecipient, fetchRecipients, updateRecipient } from '../slices/recipientSlice';
import type { Recipient, RecipientPlanLimitDetails, RecipientRequestError } from '../types';
import {
  BIRTHDAY_REMIND_DAYS,
  buildBirthdayEventPayload,
  buildCreateRecipientPayload,
  EMPTY_RECIPIENT_FORM,
  recipientToFormState,
} from '../utils/recipientForm';
import type { RecipientFormState } from '../utils/recipientForm';
import { getCustomRelationshipOptions } from '../utils/recipientOptions';
import { RecipientChoiceFields } from './RecipientChoiceFields';
import { RecipientFormAside } from './RecipientFormAside';
import { RecipientQuotaAlert } from './RecipientQuotaAlert';

const RECIPIENTS_PATH = '/nguoi-nhan';
const UPGRADE_PATH = '/goi-cao-cap';

const isPlanLimitDetails = (details: unknown): details is RecipientPlanLimitDetails =>
  typeof details === 'object' &&
  details !== null &&
  'currentCount' in details &&
  typeof details.currentCount === 'number' &&
  'maxAllowed' in details &&
  typeof details.maxAllowed === 'number';

/**
 * Lấy số hồ sơ đã dùng / hạn mức khi backend từ chối vì hết hạn mức gói.
 *
 * @param error - Lỗi trả về từ thunk tạo người nhận.
 * @returns Chi tiết hạn mức, hoặc `null` nếu không phải lỗi hết hạn mức.
 */
const getPlanLimit = (error?: RecipientRequestError) =>
  error?.code === 'FORBIDDEN_FREE_PLAN_LIMIT' && isPlanLimitDetails(error.details)
    ? error.details
    : null;

/**
 * Hạn mức cần cảnh báo: lỗi hết hạn mức từ backend, hoặc gói Miễn phí đã dùng hết hồ sơ.
 *
 * @param planLimit - Chi tiết hạn mức backend trả về khi lưu thất bại.
 * @param quota - Hạn mức đọc từ gói hiện tại.
 * @returns Số hồ sơ đã dùng và hạn mức, hoặc `null` khi chưa cần cảnh báo.
 */
const resolveQuotaWarning = (
  planLimit: RecipientPlanLimitDetails | null,
  quota: ReturnType<typeof useRecipientQuota>,
) => {
  if (planLimit) {
    return { used: planLimit.currentCount, max: planLimit.maxAllowed };
  }
  return quota?.isFree && quota.used >= quota.max ? { used: quota.used, max: quota.max } : null;
};

const CALENDAR_OPTIONS: { value: CalendarType; label: string }[] = [
  { value: 'SOLAR', label: 'Dương lịch' },
  { value: 'LUNAR', label: 'Âm lịch' },
];

/**
 * Form thêm hoặc sửa người nhận kèm tiêu đề trang và cột mẹo/hạn mức.
 *
 * @param props - Người nhận cần sửa; bỏ trống khi thêm mới.
 * @returns Nội dung trang thêm / sửa người nhận.
 */
export const RecipientForm = (props: { recipient?: Recipient }) => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const hasSubscription = useAppSelector((state) => state.billing.mySubscription !== null);
  const recipientItems = useAppSelector((state) => state.recipient.items);
  const customRelationshipOptions = useMemo(
    () => getCustomRelationshipOptions(recipientItems),
    [recipientItems],
  );
  const isEditing = props.recipient !== undefined;
  const [values, setValues] = useState<RecipientFormState>(() =>
    props.recipient ? recipientToFormState(props.recipient) : EMPTY_RECIPIENT_FORM,
  );
  // Hồ sơ đang dùng quan hệ tự nhập thì mở sẵn ô nhập quan hệ khác
  const [isCustomRelationship, setIsCustomRelationship] = useState(
    Boolean(props.recipient?.customRelationship && !props.recipient.relationshipCode),
  );
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [planLimit, setPlanLimit] = useState<RecipientPlanLimitDetails | null>(null);
  const quota = useRecipientQuota();
  // Sửa hồ sơ không tạo thêm hồ sơ mới nên không cần cảnh báo hạn mức
  const quotaWarning = resolveQuotaWarning(planLimit, isEditing ? null : quota);

  // Tải danh sách để cột hạn mức biết đã dùng bao nhiêu hồ sơ
  useEffect(() => {
    void dispatch(fetchRecipients());
  }, [dispatch]);

  // Tải thông tin gói khi mở thẳng trang thêm / sửa để hiện đúng hạn mức
  useEffect(() => {
    if (!hasSubscription) {
      void dispatch(fetchMySubscription());
    }
  }, [dispatch, hasSubscription]);

  const validation = validateRecipientForm(values);
  const errors = isSubmitted && !validation.success ? validation.errors : {};

  const goToUpgrade = () => {
    router.push(UPGRADE_PATH);
  };

  const updateValues = (patch: Partial<RecipientFormState>) => {
    setValues((current) => ({ ...current, ...patch }));
  };

  const createBirthdayEvent = async (data: RecipientFormValues, recipientId: string) => {
    const payload = userId
      ? buildBirthdayEventPayload({
          values: data,
          userId: Number(userId),
          recipientId: Number(recipientId),
        })
      : null;
    if (!payload) {
      return;
    }
    const result = await dispatch(createEventThunk(payload));
    if (result.meta.requestStatus === 'rejected') {
      toast.warning('Chưa tạo được lịch nhắc sinh nhật', {
        message: 'Bạn có thể thêm dịp này trong Lịch nhắc.',
      });
    }
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitted(true);
    if (!validation.success) {
      return;
    }

    setIsSaving(true);
    setSubmitError(null);
    setPlanLimit(null);
    const payload = buildCreateRecipientPayload(validation.data);
    const result = props.recipient
      ? await dispatch(updateRecipient({ id: props.recipient.id, payload }))
      : await dispatch(createRecipient(payload));
    if ('error' in result) {
      setIsSaving(false);
      setPlanLimit(getPlanLimit(result.payload));
      setSubmitError(result.payload?.message ?? 'Không thể lưu người nhận');
      return;
    }

    // Lịch nhắc sinh nhật chỉ tạo khi thêm mới, tránh tạo trùng sự kiện khi sửa
    if (!isEditing) {
      await createBirthdayEvent(validation.data, result.payload.id);
    }
    toast.success(isEditing ? 'Đã cập nhật người nhận' : 'Đã lưu người nhận');
    router.push(RECIPIENTS_PATH);
  };

  return (
    <div className="flex w-full flex-col gap-6 lg:gap-7">
      <BackButton fallbackHref={RECIPIENTS_PATH} label="Quay lại · Người nhận" />
      <UserPageHeader
        title={isEditing ? 'Sửa người nhận' : 'Thêm người nhận'}
        description="Càng nhiều sở thích, gợi ý càng đúng ý người nhận."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card padding="lg" radius="lg">
          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5.5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="recipient-name"
                label="Tên gọi"
                shape="rounded"
                required
                value={values.name}
                placeholder="Ví dụ: Chị Lan"
                error={errors.name}
                onChange={(event) => {
                  updateValues({ name: event.target.value });
                }}
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="recipient-birthday" className="text-xs font-semibold text-gm-ink">
                  Ngày sinh
                </label>
                <DatePicker
                  id="recipient-birthday"
                  variant="rounded"
                  value={values.birthday}
                  disableFuture
                  enableYearSelect
                  isInvalid={Boolean(errors.birthday)}
                  onChange={(value) => {
                    updateValues({ birthday: value });
                  }}
                />
                {errors.birthday && (
                  <p className="text-[13px] font-medium text-gm-error">{errors.birthday}</p>
                )}
              </div>
            </div>

            {/* Loại lịch chỉ dùng để tạo lịch nhắc sinh nhật khi thêm mới */}
            {!isEditing && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gm-ink">Loại lịch</span>
                {CALENDAR_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    tone="filter"
                    isSelected={values.calendarType === option.value}
                    selectedTone="primary"
                    onClick={() => {
                      updateValues({ calendarType: option.value });
                    }}
                  >
                    {option.label}
                  </Chip>
                ))}
                <span className="w-full text-xs font-semibold text-gm-ink-muted sm:ml-auto sm:w-auto">
                  {`Tự tạo dịp sinh nhật và nhắc trước ${BIRTHDAY_REMIND_DAYS.join(' · ')} ngày`}
                </span>
              </div>
            )}

            <RecipientChoiceFields
              values={values}
              errors={errors}
              customRelationshipOptions={customRelationshipOptions}
              isCustomRelationship={isCustomRelationship}
              onCustomRelationshipChange={setIsCustomRelationship}
              onChange={updateValues}
            />

            <TextField
              id="recipient-notes"
              label="Ghi chú"
              shape="rounded"
              value={values.notes}
              placeholder="Ví dụ: Thích màu xanh ngọc, hay uống trà buổi chiều"
              error={errors.notes}
              onChange={(event) => {
                updateValues({ notes: event.target.value });
              }}
            />

            {quotaWarning ? (
              <RecipientQuotaAlert
                planLabel={quota?.planLabel ?? 'Miễn phí'}
                used={quotaWarning.used}
                max={quotaWarning.max}
                onUpgrade={goToUpgrade}
              />
            ) : (
              submitError && <InlineAlert variant="error" message={submitError} />
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                size="md"
                disabled={isSaving}
                onClick={() => {
                  router.push(RECIPIENTS_PATH);
                }}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSaving}
                loadingText="Đang lưu..."
              >
                {isEditing ? 'Lưu thay đổi' : 'Lưu người nhận'}
              </Button>
            </div>
          </form>
        </Card>

        <RecipientFormAside onUpgrade={goToUpgrade} />
      </div>
    </div>
  );
};
