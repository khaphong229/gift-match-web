'use client';

/**
 * RecipientList — Trang danh sách người nhận quà (Figma: U04 · Hồ sơ người nhận).
 *
 * - Tải danh sách người nhận và sự kiện lịch nhắc để tính dịp sắp tới của từng người
 * - Lọc theo nhóm quan hệ bằng hàng chip
 * - Hiện băng hạn mức khi người dùng đang ở gói Miễn phí
 * - Xoá người nhận qua hộp thoại xác nhận
 * - Xử lý các trạng thái: đang tải / lỗi / trống / có dữ liệu
 */

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, Chip, EmptyState, InlineAlert, Modal, toast } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { fetchMySubscription } from '@/features/billing/slices/billingSlice';
import { fetchUpcomingEvents } from '@/features/calendar/slices/calendarSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useRecipientQuota } from '../hooks/useRecipientQuota';
import { deleteRecipient, fetchRecipients } from '../slices/recipientSlice';
import type { Recipient } from '../types';
import { getNextRecipientOccasion } from '../utils/recipientOccasion';
import { matchesRecipientFilter, RECIPIENT_FILTER_OPTIONS } from '../utils/recipientOptions';
import type { RecipientFilter } from '../utils/recipientOptions';
import { RecipientCard } from './RecipientCard';
import { RecipientPlanBanner } from './RecipientPlanBanner';

const ADD_RECIPIENT_PATH = '/nguoi-nhan/them';

const RecipientSkeleton = () => (
  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
    {[1, 2, 3].map((key) => (
      <div key={key} className="h-48 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
    ))}
  </div>
);

/**
 * Thẻ ô khoá hiển thị ở cuối lưới khi gói Miễn phí đã chạm giới hạn hồ sơ người nhận.
 *
 * @param props - Số hồ sơ đã dùng và hạn mức tối đa của gói.
 * @returns Thẻ nhắc nâng cấp Premium dạng khung nét đứt.
 */
const LockedLimitSlot = (props: { used: number; max: number }) => (
  <article className="flex w-full flex-col items-center justify-center gap-2.5 rounded-gm-card-lg border-[1.5px] border-dashed border-gm-outline bg-gm-surface-muted p-5 text-center">
    <span className="flex size-9 items-center justify-center rounded-full bg-[#F9E5AD] text-gm-coin-ink">
      <AppIcon name="lock" size={18} />
    </span>
    <h2 className="text-[15px] font-bold text-gm-ink">
      {`Đã đạt giới hạn ${props.used}/${props.max} hồ sơ`}
    </h2>
    <p className="max-w-[260px] text-xs text-gm-ink-muted">
      Nâng cấp Premium để tạo thêm hồ sơ người nhận không giới hạn.
    </p>
    <Button href="/goi-cao-cap" variant="secondary" size="sm">
      Nâng cấp Premium
    </Button>
  </article>
);

/**
 * Danh sách người nhận dạng lưới thẻ, kèm tiêu đề trang và nút thêm người nhận.
 *
 * @returns Nội dung trang người nhận.
 */
export const RecipientList = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const hasSubscription = useAppSelector((state) => state.billing.mySubscription !== null);
  const items = useAppSelector((state) => state.recipient.items);
  const status = useAppSelector((state) => state.recipient.status);
  const errorMessage = useAppSelector((state) => state.recipient.errorMessage);
  const events = useAppSelector((state) => state.calendar.upcomingEvents);
  const quota = useRecipientQuota();
  const [filter, setFilter] = useState<RecipientFilter>('all');
  const [deleteTarget, setDeleteTarget] = useState<Recipient | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const closeDeleteDialog = () => {
    if (!isDeleting) {
      setDeleteTarget(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setIsDeleting(true);
    const result = await dispatch(deleteRecipient(deleteTarget.id));
    setIsDeleting(false);
    if ('error' in result) {
      toast.error(result.payload?.message ?? 'Không thể xoá người nhận');
      return;
    }
    if (userId) {
      void dispatch(fetchUpcomingEvents(Number(userId)));
    }
    toast.success(`Đã xoá ${deleteTarget.name}`);
    setDeleteTarget(null);
  };

  useEffect(() => {
    void dispatch(fetchRecipients());
  }, [dispatch]);

  // Tải thông tin gói khi mở thẳng trang /nguoi-nhan để hiển thị đúng hạn mức
  useEffect(() => {
    if (!hasSubscription) {
      void dispatch(fetchMySubscription());
    }
  }, [dispatch, hasSubscription]);

  // Sự kiện lịch nhắc dùng để hiện dịp sắp tới trên từng thẻ
  useEffect(() => {
    if (userId) {
      void dispatch(fetchUpcomingEvents(Number(userId)));
    }
  }, [dispatch, userId]);

  const isInitialLoading = status === 'loading' && items.length === 0;
  const isEmpty = status === 'idle' && items.length === 0;
  const visibleItems = items.filter((recipient) => matchesRecipientFilter(recipient, filter));
  const isQuotaReached = Boolean(quota?.isFree && quota.used >= quota.max);
  const showLockedLimitSlot = isQuotaReached && filter === 'all';
  // Chỉ hiện chip của nhóm đang có người nhận; luôn giữ "Tất cả" và chip đang chọn
  const filterOptions = RECIPIENT_FILTER_OPTIONS.filter(
    (option) =>
      option.value === 'all' ||
      option.value === filter ||
      items.some((recipient) => matchesRecipientFilter(recipient, option.value)),
  );

  return (
    <div className="flex w-full flex-col gap-6 lg:gap-7">
      <UserPageHeader
        title="Hồ sơ người nhận"
        actions={
          <Button
            href={ADD_RECIPIENT_PATH}
            variant="primary"
            size="md"
            disabled={isQuotaReached}
            leftIcon={<AppIcon name="plus" size={18} />}
          >
            Thêm người nhận
          </Button>
        }
      />

      {quota?.isFree && (
        <RecipientPlanBanner planLabel={quota.planLabel} used={quota.used} max={quota.max} />
      )}

      {status === 'failed' && errorMessage && (
        <InlineAlert
          variant="error"
          title="Không thể tải danh sách người nhận"
          message={errorMessage}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchRecipients());
          }}
        />
      )}

      {isInitialLoading && <RecipientSkeleton />}

      {isEmpty && (
        <EmptyState
          title="Chưa có người nhận nào"
          description="Thêm người đầu tiên để GiGi gợi ý quà hợp gu hơn."
          actionLabel="Thêm người nhận"
          onActionClick={() => {
            router.push(ADD_RECIPIENT_PATH);
          }}
        />
      )}

      {items.length > 0 && (
        <nav className="flex flex-wrap gap-2" aria-label="Lọc theo quan hệ">
          {filterOptions.map((option) => (
            <Chip
              key={option.value}
              tone="filter"
              isSelected={filter === option.value}
              selectedTone="primary"
              onClick={() => {
                setFilter(option.value);
              }}
            >
              {option.value === 'all' ? `${option.label} (${items.length})` : option.label}
            </Chip>
          ))}
        </nav>
      )}

      {items.length > 0 && visibleItems.length === 0 && (
        <EmptyState
          title="Chưa có người nhận trong nhóm này"
          actionLabel="Xem tất cả"
          onActionClick={() => {
            setFilter('all');
          }}
        />
      )}

      {visibleItems.length > 0 && (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((recipient) => (
            <li key={recipient.id} className="flex">
              <RecipientCard
                recipient={recipient}
                occasion={getNextRecipientOccasion({ recipient, events })}
                onDelete={() => {
                  setDeleteTarget(recipient);
                }}
              />
            </li>
          ))}
          {showLockedLimitSlot && quota && (
            <li className="flex">
              <LockedLimitSlot used={quota.used} max={quota.max} />
            </li>
          )}
        </ul>
      )}

      <Modal
        isOpen={deleteTarget !== null}
        onClose={closeDeleteDialog}
        size="sm"
        title="Xoá người nhận?"
        subtitle={
          deleteTarget
            ? `Hồ sơ ${deleteTarget.name} và toàn bộ dữ liệu liên quan sẽ bị xoá.`
            : undefined
        }
        closeOnBackdrop={!isDeleting}
        footer={
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" size="sm" disabled={isDeleting} onClick={closeDeleteDialog}>
              Huỷ
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isDeleting}
              loadingText="Đang xoá..."
              onClick={() => {
                void handleDelete();
              }}
            >
              Xoá người nhận
            </Button>
          </div>
        }
      >
        <p className="text-sm text-gm-ink-secondary">
          Sau khi xác nhận, các sự kiện, lịch nhắc, thông báo và thiết bị liên quan tới người nhận
          này sẽ bị xoá khỏi hệ thống và không thể khôi phục.
        </p>
      </Modal>
    </div>
  );
};
