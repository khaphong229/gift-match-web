'use client';

/**
 * RecipientDetailView — Trang chi tiết người nhận `/nguoi-nhan/[id]` (Figma 217:3687, 217:3924):
 * hồ sơ, tab "Lịch sử đã tặng" / "Quà đã lưu" và cột thông tin bên phải.
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BackButton, Badge, Button, EmptyState, InlineAlert, Modal } from '@/components/ui';
import { fetchUpcomingEvents } from '@/features/calendar/slices/calendarSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useRecipientGifts } from '../hooks/useRecipientGifts';
import { fetchRecipients } from '../slices/recipientSlice';
import type { RecipientGift } from '../types';
import { summarizeGiftedGifts } from '../utils/recipientGift';
import { getNextRecipientOccasion } from '../utils/recipientOccasion';
import { MarkGiftedModal } from './MarkGiftedModal';
import { RecipientGiftHistoryTab } from './RecipientGiftHistoryTab';
import { RecipientGiftSidebar } from './RecipientGiftSidebar';
import { RecipientProfileCard } from './RecipientProfileCard';
import { RecipientSavedGiftsTab } from './RecipientSavedGiftsTab';

export type RecipientDetailTab = 'history' | 'saved';

const TAB_QUERY: Record<RecipientDetailTab, string> = { history: 'lich-su', saved: 'da-luu' };

const RecipientTabLink = (props: {
  recipientId: string;
  tab: RecipientDetailTab;
  isActive: boolean;
  label: string;
  count: number;
}) => (
  <Link
    href={`/nguoi-nhan/${props.recipientId}?tab=${TAB_QUERY[props.tab]}`}
    scroll={false}
    aria-current={props.isActive ? 'page' : undefined}
    className={`-mb-px flex items-center gap-2 border-b-[3px] px-0.5 pb-2.5 text-[15px] font-bold transition-colors ${
      props.isActive
        ? 'border-gm-primary text-gm-ink'
        : 'border-transparent text-gm-ink-muted hover:text-gm-ink'
    }`}
  >
    {props.label}
    <Badge variant={props.isActive ? 'primary' : 'neutral'}>{String(props.count)}</Badge>
  </Link>
);

/**
 * Hộp xác nhận xoá: bỏ lưu (SAVED) hoặc xoá khỏi lịch sử khi lỡ bấm "đã tặng" (GIFTED).
 *
 * @param props - Món cần xoá, trạng thái xoá và các hàm đóng / xác nhận.
 * @returns Modal xác nhận.
 */
const DeleteGiftDialog = (props: {
  gift: RecipientGift | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) => (
  <Modal
    isOpen={props.gift !== null}
    onClose={props.onClose}
    size="sm"
    title={props.gift?.status === 'GIFTED' ? 'Xoá khỏi lịch sử?' : 'Bỏ lưu món quà?'}
    subtitle={props.gift?.productName}
    closeOnBackdrop={!props.isDeleting}
    footer={
      <div className="flex justify-end gap-2.5">
        <Button variant="secondary" size="sm" disabled={props.isDeleting} onClick={props.onClose}>
          Huỷ
        </Button>
        <Button variant="danger" size="sm" isLoading={props.isDeleting} onClick={props.onConfirm}>
          {props.gift?.status === 'GIFTED' ? 'Xoá khỏi lịch sử' : 'Bỏ lưu'}
        </Button>
      </div>
    }
  >
    <p className="text-sm text-gm-ink-secondary">
      {props.gift?.status === 'GIFTED'
        ? 'Chỉ nên xoá khi lỡ đánh dấu nhầm. GiGi sẽ có thể gợi ý lại món này.'
        : 'Món quà sẽ biến mất khỏi tab Quà đã lưu.'}
    </p>
  </Modal>
);

/**
 * Nội dung trang chi tiết người nhận.
 *
 * @param props - ID người nhận và tab đang mở.
 * @returns Trang chi tiết, khung chờ hoặc thông báo không tìm thấy.
 */
export const RecipientDetailView = (props: { recipientId: string; tab: RecipientDetailTab }) => {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const recipient = useAppSelector((state) =>
    state.recipient.items.find((item) => item.id === props.recipientId),
  );
  const events = useAppSelector((state) => state.calendar.upcomingEvents);
  const gifts = useRecipientGifts(props.recipientId);
  const [markingGift, setMarkingGift] = useState<RecipientGift | null>(null);
  const [deletingGift, setDeletingGift] = useState<RecipientGift | null>(null);
  const [isFetchingRecipient, setIsFetchingRecipient] = useState(true);

  // Luôn tải lại danh sách để có dữ liệu mới nhất khi mở thẳng đường dẫn chi tiết
  useEffect(() => {
    const load = async () => {
      await dispatch(fetchRecipients());
      setIsFetchingRecipient(false);
    };
    void load();
  }, [dispatch]);

  useEffect(() => {
    if (userId) {
      void dispatch(fetchUpcomingEvents(Number(userId)));
    }
  }, [dispatch, userId]);

  if (!recipient) {
    return isFetchingRecipient ? (
      <div className="flex flex-col gap-6" aria-hidden="true">
        <div className="h-36 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
        <div className="h-96 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
      </div>
    ) : (
      <EmptyState
        title="Không tìm thấy người nhận"
        description="Hồ sơ có thể đã bị xoá."
        extraContent={
          <Button variant="primary" href="/nguoi-nhan">
            Về danh sách người nhận
          </Button>
        }
      />
    );
  }

  const occasion = getNextRecipientOccasion({ recipient, events });
  const summary = summarizeGiftedGifts(gifts.giftedGifts);

  return (
    <div className="flex w-full flex-col gap-6">
      <BackButton fallbackHref="/nguoi-nhan" label="Hồ sơ người nhận" />

      <RecipientProfileCard
        recipient={recipient}
        occasion={occasion}
        giftedCount={gifts.giftedGifts.length}
        savedCount={gifts.savedGifts.length}
        totalSpent={summary.total}
      />

      <nav aria-label="Quà của người nhận" className="flex gap-7 border-b border-gm-outline">
        <RecipientTabLink
          recipientId={recipient.id}
          tab="history"
          isActive={props.tab === 'history'}
          label="Lịch sử đã tặng"
          count={gifts.giftedGifts.length}
        />
        <RecipientTabLink
          recipientId={recipient.id}
          tab="saved"
          isActive={props.tab === 'saved'}
          label="Quà đã lưu"
          count={gifts.savedGifts.length}
        />
      </nav>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          {gifts.loadError && (
            <InlineAlert variant="error" title="Không tải được quà" message={gifts.loadError} />
          )}
          {gifts.isLoading && (
            <div className="h-80 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
          )}
          {!gifts.isLoading && !gifts.loadError && props.tab === 'history' && (
            <RecipientGiftHistoryTab
              gifts={gifts.giftedGifts}
              savedProductIds={gifts.savedProductIds}
              busyGiftId={gifts.busyGiftId}
              onSaveAgain={(gift) => {
                void gifts.saveAgain(gift);
              }}
              onDelete={setDeletingGift}
            />
          )}
          {!gifts.isLoading && !gifts.loadError && props.tab === 'saved' && (
            <RecipientSavedGiftsTab
              gifts={gifts.savedGifts}
              recipientName={recipient.name}
              busyGiftId={gifts.busyGiftId}
              onMarkGifted={setMarkingGift}
              onRemove={setDeletingGift}
            />
          )}
        </div>

        <RecipientGiftSidebar
          recipient={recipient}
          occasion={occasion}
          tab={props.tab}
          savedGifts={gifts.savedGifts}
          giftedGifts={gifts.giftedGifts}
        />
      </div>

      <MarkGiftedModal
        gift={markingGift}
        recipientName={recipient.name}
        isSubmitting={markingGift !== null && gifts.busyGiftId === markingGift.id}
        onClose={() => {
          setMarkingGift(null);
        }}
        onSubmit={async (payload) => {
          if (!markingGift) {
            return;
          }
          const isDone = await gifts.markGifted(markingGift.id, payload);
          if (isDone) {
            setMarkingGift(null);
          }
        }}
      />

      <DeleteGiftDialog
        gift={deletingGift}
        isDeleting={deletingGift !== null && gifts.busyGiftId === deletingGift.id}
        onClose={() => {
          setDeletingGift(null);
        }}
        onConfirm={async () => {
          if (!deletingGift) {
            return;
          }
          const isDone = await gifts.removeGift(deletingGift);
          if (isDone) {
            setDeletingGift(null);
          }
        }}
      />
    </div>
  );
};
