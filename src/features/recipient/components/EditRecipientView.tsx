'use client';

/**
 * EditRecipientView — Trang sửa người nhận: tìm hồ sơ theo ID rồi mở `RecipientForm` ở chế độ sửa.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { fetchRecipients } from '../slices/recipientSlice';
import { RecipientForm } from './RecipientForm';

/**
 * Nội dung trang sửa người nhận.
 *
 * @param props - ID người nhận lấy từ đường dẫn.
 * @returns Form sửa, khung chờ khi đang tải, hoặc thông báo không tìm thấy.
 */
export const EditRecipientView = (props: { recipientId: string }) => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const recipient = useAppSelector((state) =>
    state.recipient.items.find((item) => item.id === props.recipientId),
  );
  const [isFetching, setIsFetching] = useState(true);

  // Luôn tải lại danh sách để có dữ liệu mới nhất khi mở thẳng đường dẫn sửa
  useEffect(() => {
    const load = async () => {
      await dispatch(fetchRecipients());
      setIsFetching(false);
    };
    void load();
  }, [dispatch]);

  if (recipient) {
    return <RecipientForm key={recipient.id} recipient={recipient} />;
  }

  if (isFetching) {
    return (
      <div
        className="mx-auto w-full max-w-[1344px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-9"
        aria-hidden="true"
      >
        <div className="h-130 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
      </div>
    );
  }

  return (
    <EmptyState
      title="Không tìm thấy người nhận"
      description="Hồ sơ này không tồn tại hoặc đã bị xoá."
      actionLabel="Về danh sách người nhận"
      onActionClick={() => {
        router.push('/nguoi-nhan');
      }}
    />
  );
};
