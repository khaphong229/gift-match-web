'use client';

/**
 * RecipientList — Trang danh sách người nhận quà (Figma: U04 · Người nhận).
 *
 * - Tải danh sách người nhận và sự kiện lịch nhắc để tính dịp sắp tới của từng người
 * - Hiện băng hạn mức khi người dùng đang ở gói Miễn phí
 * - Xử lý các trạng thái: đang tải / lỗi / trống / có dữ liệu
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { EmptyState, InlineAlert } from '@/components/ui';
import { fetchUpcomingEvents } from '@/features/calendar/slices/calendarSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useRecipientQuota } from '../hooks/useRecipientQuota';
import { fetchRecipients } from '../slices/recipientSlice';
import { getNextRecipientOccasion } from '../utils/recipientOccasion';
import { RecipientCard } from './RecipientCard';
import { RecipientPlanBanner } from './RecipientPlanBanner';

const ADD_RECIPIENT_PATH = '/nguoi-nhan/them';

const RecipientSkeleton = () => (
  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
    {[1, 2, 3].map((key) => (
      <div key={key} className="h-83 animate-pulse rounded-[28px] bg-gm-surface-muted" />
    ))}
  </div>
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
  const items = useAppSelector((state) => state.recipient.items);
  const status = useAppSelector((state) => state.recipient.status);
  const errorMessage = useAppSelector((state) => state.recipient.errorMessage);
  const events = useAppSelector((state) => state.calendar.upcomingEvents);
  const quota = useRecipientQuota();

  useEffect(() => {
    void dispatch(fetchRecipients());
  }, [dispatch]);

  // Sự kiện lịch nhắc dùng để hiện dịp sắp tới trên từng thẻ
  useEffect(() => {
    if (userId) {
      void dispatch(fetchUpcomingEvents(Number(userId)));
    }
  }, [dispatch, userId]);

  const isInitialLoading = status === 'loading' && items.length === 0;
  const isEmpty = status === 'idle' && items.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-[1344px] flex-col gap-6 px-4 pt-6 sm:px-6 lg:gap-8 lg:px-8 lg:pt-9">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] leading-[1.2] font-bold text-gm-ink sm:text-[32px]">
            Người nhận của bạn
          </h1>
          <p className="text-base text-gm-ink-muted">
            Lưu sở thích một lần, lần sau GiGi gợi ý quà nhanh hơn.
          </p>
        </div>
        <Link
          href={ADD_RECIPIENT_PATH}
          className="inline-flex h-13 shrink-0 items-center justify-center self-start rounded-full bg-gm-primary px-6 text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-gm-primary-ink active:scale-[0.98] sm:self-auto"
        >
          + Thêm người nhận
        </Link>
      </header>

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
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((recipient, index) => (
            <li key={recipient.id} className="flex">
              <RecipientCard
                recipient={recipient}
                occasion={getNextRecipientOccasion({ recipient, events })}
                index={index}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
