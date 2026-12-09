'use client';

import { useRouter } from 'next/navigation';
import type * as React from 'react';
import { useState } from 'react';
import { CheckIcon } from '@/components/icons';
import { Button, DatePicker, Select, TextField, toast } from '@/components/ui';
import { updateMyProfile } from '@/features/auth/slices/authSlice';
import type { AuthUser } from '@/features/auth/types';
import { useAppDispatch } from '@/stores/hooks';
import type { ProfileFormErrors, ProfileFormValues } from '../utils/profileForm';
import {
  buildProfilePayload,
  GENDER_OPTIONS,
  toProfileFormValues,
  validateProfileForm,
} from '../utils/profileForm';

const PROFILE_PATH = '/tai-khoan';
const FIRST_NAME_MAX_LENGTH = 40;
const LAST_NAME_MAX_LENGTH = 40;
const FULL_NAME_MAX_LENGTH = 80;

type ProfilePersonalFormProps = {
  user: AuthUser;
  redirectOnSave?: boolean;
  showCancelLink?: boolean;
};

/**
 * Form chỉnh sửa thông tin cá nhân dùng chung cho `/tai-khoan` và `/tai-khoan/chinh-sua`.
 *
 * @param props - Thông tin người dùng hiện tại và hành vi sau khi lưu.
 * @returns Form hồ sơ cá nhân lưu qua PATCH /auth/me.
 */
export const ProfilePersonalForm = (props: ProfilePersonalFormProps) => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [values, setValues] = useState<ProfileFormValues>(() => toProfileFormValues(props.user));
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const errors: ProfileFormErrors = isSubmitted ? validateProfileForm(values) : {};

  const updateField = (field: keyof ProfileFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitted(true);
    if (Object.keys(validateProfileForm(values)).length > 0) {
      return;
    }

    const payload = buildProfilePayload(values, props.user);
    if (Object.keys(payload).length === 0) {
      if (props.redirectOnSave) {
        router.push(PROFILE_PATH);
      } else {
        toast.info('Chưa có thay đổi mới');
      }
      return;
    }

    setIsSaving(true);
    const result = await dispatch(updateMyProfile(payload));
    setIsSaving(false);

    if (result.meta.requestStatus === 'fulfilled') {
      toast.success('Đã cập nhật hồ sơ');
      if (props.redirectOnSave) {
        router.push(PROFILE_PATH);
      }
      return;
    }

    toast.error('Cập nhật hồ sơ thất bại', {
      message: typeof result.payload === 'string' ? result.payload : undefined,
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          id="profile-first-name"
          label="Tên"
          shape="rounded"
          required
          maxLength={FIRST_NAME_MAX_LENGTH}
          value={values.firstName}
          error={errors.firstName}
          rightSlot={
            <span className="text-xs text-gm-ink-muted">
              {values.firstName.length}/{FIRST_NAME_MAX_LENGTH}
            </span>
          }
          onChange={(event) => {
            updateField('firstName', event.target.value);
          }}
        />

        <TextField
          id="profile-last-name"
          label="Họ"
          shape="rounded"
          maxLength={LAST_NAME_MAX_LENGTH}
          value={values.lastName}
          onChange={(event) => {
            updateField('lastName', event.target.value);
          }}
        />
      </div>

      <TextField
        id="profile-full-name"
        label="Họ tên đầy đủ"
        shape="rounded"
        maxLength={FULL_NAME_MAX_LENGTH}
        autoComplete="name"
        helperText="Dùng cho thần số học (số Linh hồn, Sứ mệnh)."
        value={values.fullName}
        onChange={(event) => {
          updateField('fullName', event.target.value);
        }}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-gender" className="text-xs font-semibold text-gm-ink">
            Giới tính
          </label>
          <Select
            id="profile-gender"
            fullWidth
            value={values.gender}
            options={GENDER_OPTIONS}
            className="[&>button]:h-[46px] [&>button]:border [&>button]:border-gm-outline [&>button]:font-normal"
            onChange={(value) => {
              updateField('gender', value);
            }}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-birth-date" className="text-xs font-semibold text-gm-ink">
            Ngày sinh
          </label>
          <DatePicker
            id="profile-birth-date"
            variant="rounded"
            value={values.birthDate}
            disableFuture
            enableYearSelect
            onChange={(value) => {
              updateField('birthDate', value);
            }}
          />
          <p className="text-[13px] font-medium text-gm-ink-muted">
            Dùng để gợi ý quà theo cung hoàng đạo và thần số học.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          id="profile-email"
          label="Email"
          shape="rounded"
          type="email"
          value={props.user.email}
          disabled
          helperText="Email đăng nhập không đổi được tại đây."
        />

        <TextField
          id="profile-phone"
          label="Số điện thoại"
          shape="rounded"
          type="tel"
          inputMode="tel"
          placeholder="0912 345 678"
          maxLength={16}
          value={values.phone}
          error={errors.phone}
          onChange={(event) => {
            updateField('phone', event.target.value);
          }}
        />
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        {props.showCancelLink && (
          <Button href={PROFILE_PATH} variant="secondary">
            Huỷ
          </Button>
        )}
        <Button
          type="submit"
          variant="primary"
          isLoading={isSaving}
          loadingText="Đang lưu"
          leftIcon={<CheckIcon size={18} />}
        >
          Lưu thay đổi
        </Button>
      </div>
    </form>
  );
};
