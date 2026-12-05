import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { RecipientList } from '@/features/recipient/components/RecipientList';

export const metadata: Metadata = {
  title: 'Người nhận quà | GiftMatch',
  description: 'Quản lý danh sách người nhận quà, sở thích và dịp sắp tới của từng người.',
};

export default function RecipientsPage() {
  return (
    <UserLayout activeNav="recipients">
      <RecipientList />
    </UserLayout>
  );
}
