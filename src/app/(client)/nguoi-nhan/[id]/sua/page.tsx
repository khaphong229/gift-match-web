import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { EditRecipientView } from '@/features/recipient/components/EditRecipientView';

export const metadata: Metadata = {
  title: 'Sửa người nhận | GiftMatch',
  description: 'Cập nhật sở thích và điều cần tránh của người nhận để GiGi gợi ý quà đúng ý hơn.',
};

/**
 * Trang sửa hồ sơ người nhận.
 *
 * @param props - Tham số đường dẫn chứa ID người nhận.
 * @returns Trang sửa người nhận bọc trong UserLayout.
 */
export default async function EditRecipientPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return (
    <UserLayout activeNav="recipients">
      <EditRecipientView recipientId={id} />
    </UserLayout>
  );
}
