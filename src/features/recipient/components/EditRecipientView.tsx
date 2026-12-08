'use client';

/**
 * EditRecipientView — Trang sửa người nhận: tìm hồ sơ theo ID rồi mở `RecipientForm` ở chế độ sửa.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BackButton, EmptyState } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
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
      <div className="flex w-full flex-col gap-6 lg:gap-7">
        <BackButton fallbackHref="/nguoi-nhan" label="Quay lại · Người nhận" />
        <UserPageHeader
          title="Sửa người nhận"
          description="Càng nhiều sở thích, gợi ý càng đúng ý người nhận."
        />
        <div
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
          aria-hidden="true"
        >
          <div className="h-130 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
          <div className="flex flex-col gap-4">
            <div className="h-60 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
            <div className="h-44 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
          </div>
        </div>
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
