import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { RecipientForm } from '@/features/recipient/components/RecipientForm';

export const metadata: Metadata = {
  title: 'Thêm người nhận | GiftMatch',
  description: 'Lưu sở thích và điều cần tránh của người nhận để GiGi gợi ý quà đúng ý hơn.',
};

export default function AddRecipientPage() {
  return (
    <UserLayout activeNav="recipients">
      <RecipientForm />
    </UserLayout>
  );
}
