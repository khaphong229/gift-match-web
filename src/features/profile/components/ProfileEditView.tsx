'use client';

import { BackButton, Card } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { useAppSelector } from '@/stores/hooks';
import { ProfilePersonalForm } from './ProfilePersonalForm';

/**
 * Trang chỉnh sửa thông tin cá nhân, lưu qua PATCH /auth/me.
 *
 * @returns Tiêu đề trang và form sửa hồ sơ.
 */
export const ProfileEditView = () => {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <div className="flex w-full flex-col gap-6">
      <BackButton fallbackHref="/tai-khoan" label="Quay lại · Tài khoản" />
      <UserPageHeader title="Chỉnh sửa thông tin cá nhân" />
      {user && (
        <Card radius="lg" padding="lg" className="w-full max-w-3xl">
          <ProfilePersonalForm key={user.id} user={user} redirectOnSave showCancelLink />
        </Card>
      )}
    </div>
  );
};
