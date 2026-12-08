import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { RecipientDetailView } from '@/features/recipient/components/RecipientDetailView';

export const metadata: Metadata = {
  title: 'Quà của người nhận | GiftMatch',
  description: 'Xem quà đã lưu để tặng và lịch sử quà đã tặng cho từng người nhận.',
};

/**
 * Trang chi tiết người nhận: tab Lịch sử đã tặng (`?tab=lich-su`) và Quà đã lưu (`?tab=da-luu`).
 *
 * @param props - ID người nhận và query chọn tab.
 * @returns Trang chi tiết người nhận bọc trong UserLayout.
 */
export default async function RecipientDetailPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await props.params;
  const { tab } = await props.searchParams;
  return (
    <UserLayout activeNav="recipients">
      <RecipientDetailView recipientId={id} tab={tab === 'da-luu' ? 'saved' : 'history'} />
    </UserLayout>
  );
}
