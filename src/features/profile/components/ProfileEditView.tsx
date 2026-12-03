'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ADMIN_INPUT_CLASS } from '@/components/admin/form/adminFormClasses';
import { AdminFormField } from '@/components/admin/form/AdminFormField';
import { CheckIcon } from '@/components/icons';
import { Button, DatePicker, InitialsAvatar, Select, toast } from '@/components/ui';
import { updateMyProfile } from '@/features/auth/slices/authSlice';
import type { AuthUser } from '@/features/auth/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import type { ProfileFormErrors, ProfileFormValues } from '../utils/profileForm';
import {
  buildProfilePayload,
  GENDER_OPTIONS,
  toProfileFormValues,
  validateProfileForm,
} from '../utils/profileForm';
import { ProfileCard } from './ProfileCard';

const PROFILE_PATH = '/tai-khoan';
const FIRST_NAME_MAX_LENGTH = 40;
const LAST_NAME_MAX_LENGTH = 40;
const FULL_NAME_MAX_LENGTH = 80;

const CharacterCount = (props: { value: string; max: number }) => (
  <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-xs text-gm-ink-muted">
    {props.value.length}/{props.max}
  </span>
);

const ProfileEditForm = (props: { user: AuthUser }) => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [values, setValues] = useState<ProfileFormValues>(toProfileFormValues(props.user));
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const errors: ProfileFormErrors = isSubmitted ? validateProfileForm(values) : {};

  const updateField = (field: keyof ProfileFormValues, value: string) => {
    setValues({ ...values, [field]: value });
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitted(true);
    if (Object.keys(validateProfileForm(values)).length > 0) {
      return;
    }

    const payload = buildProfilePayload(values, props.user);
    if (Object.keys(payload).length === 0) {
      router.push(PROFILE_PATH);
      return;
    }

    setIsSaving(true);
    const result = await dispatch(updateMyProfile(payload));
    setIsSaving(false);
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success('Đã cập nhật hồ sơ');
      router.push(PROFILE_PATH);
      return;
    }
    toast.error('Cập nhật hồ sơ thất bại', {
      message: typeof result.payload === 'string' ? result.payload : undefined,
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
      <ProfileCard title="Thông tin cơ bản">
        <div className="flex items-center gap-[18px]">
          <InitialsAvatar
            initials={props.user.initials}
            imageUrl={props.user.avatarUrl}
            alt={props.user.name}
            size="xl"
          />
          <p className="text-[13px] text-gm-ink-muted">
            Ảnh đại diện lấy từ tài khoản Google, nếu không có sẽ dùng chữ cái đầu của tên.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <AdminFormField id="profile-first-name" label="Tên" required error={errors.firstName}>
            <div className="relative">
              <input
                id="profile-first-name"
                type="text"
                value={values.firstName}
                maxLength={FIRST_NAME_MAX_LENGTH}
                aria-invalid={Boolean(errors.firstName)}
                onChange={(event) => {
                  updateField('firstName', event.target.value);
                }}
                className={`${ADMIN_INPUT_CLASS} pr-16`}
              />
              <CharacterCount value={values.firstName} max={FIRST_NAME_MAX_LENGTH} />
            </div>
          </AdminFormField>

          <AdminFormField id="profile-last-name" label="Họ">
            <input
              id="profile-last-name"
              type="text"
              value={values.lastName}
              maxLength={LAST_NAME_MAX_LENGTH}
              onChange={(event) => {
                updateField('lastName', event.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </div>

        <AdminFormField
          id="profile-full-name"
          label="Họ tên đầy đủ"
          hint="Dùng cho thần số học (số Linh hồn, Sứ mệnh)."
        >
          <input
            id="profile-full-name"
            type="text"
            value={values.fullName}
            maxLength={FULL_NAME_MAX_LENGTH}
            autoComplete="name"
            onChange={(event) => {
              updateField('fullName', event.target.value);
            }}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[200px_minmax(0,1fr)]">
          <AdminFormField id="profile-gender" label="Giới tính">
            <Select
              id="profile-gender"
              fullWidth
              value={values.gender}
              options={GENDER_OPTIONS}
              onChange={(value) => {
                updateField('gender', value);
              }}
            />
          </AdminFormField>
          <AdminFormField
            id="profile-birth-date"
            label="Ngày sinh"
            hint="Dùng để gợi ý quà theo cung hoàng đạo và thần số học."
          >
            <DatePicker
              id="profile-birth-date"
              value={values.birthDate}
              disableFuture
              onChange={(value) => {
                updateField('birthDate', value);
              }}
            />
          </AdminFormField>
        </div>
      </ProfileCard>

      <ProfileCard title="Liên hệ & đăng nhập">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <AdminFormField
            id="profile-email"
            label="Email"
            hint="Email đăng nhập không đổi được tại đây."
          >
            <input
              id="profile-email"
              type="email"
              value={props.user.email}
              disabled
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
          <AdminFormField id="profile-phone" label="Số điện thoại" error={errors.phone}>
            <input
              id="profile-phone"
              type="tel"
              inputMode="tel"
              value={values.phone}
              placeholder="0912 345 678"
              maxLength={16}
              aria-invalid={Boolean(errors.phone)}
              onChange={(event) => {
                updateField('phone', event.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </div>
      </ProfileCard>

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Link
          href={PROFILE_PATH}
          className="inline-flex h-11 items-center justify-center rounded-full px-6 text-sm font-bold text-gm-ink-secondary transition-colors hover:bg-gm-surface-muted hover:text-gm-ink"
        >
          Huỷ
        </Link>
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

/**
 * Trang chỉnh sửa thông tin cá nhân, lưu qua PATCH /auth/me.
 *
 * @returns Tiêu đề trang và form sửa hồ sơ.
 */
export const ProfileEditView = () => {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <div className="mx-auto flex w-full max-w-[980px] flex-col gap-6 px-4 py-6 sm:px-6 lg:py-9">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight text-gm-ink sm:text-4xl">
        Chỉnh sửa thông tin cá nhân
      </h1>
      {user && <ProfileEditForm key={user.id} user={user} />}
    </div>
  );
};
