import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { ProfileEditView } from '@/features/profile/components';

export const metadata: Metadata = {
  title: 'Chỉnh sửa thông tin cá nhân | GiftMatch',
  description: 'Cập nhật tên và họ tên đầy đủ cho tài khoản GiftMatch',
};

export default function AccountEditPage() {
  return (
    <UserLayout>
      <ProfileEditView />
    </UserLayout>
  );
}
