import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { ProfileView } from '@/features/profile/components';

export const metadata: Metadata = {
  title: 'Tài khoản của tôi | GiftMatch',
  description: 'Xem hồ sơ cá nhân và quản lý tài khoản GiftMatch',
};

export default function AccountPage() {
  return (
    <UserLayout>
      <ProfileView />
    </UserLayout>
  );
}
