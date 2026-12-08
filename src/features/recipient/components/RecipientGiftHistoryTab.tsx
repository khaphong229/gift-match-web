'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { GiftIcon } from '@/components/icons';
import { Badge, Chip, EmptyState, IconButton, SaveActionButton } from '@/components/ui';
import { formatMerchantName } from '@/features/wishlist/utils/wishlistPrice';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { RecipientGift } from '../types';
import { formatGiftDate, groupGiftsByYear } from '../utils/recipientGift';

const GiftThumbnail = (props: { gift: RecipientGift }) => (
  <div className="relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gm-primary-soft text-gm-primary">
    {props.gift.thumbnailUrl ? (
      <Image
        src={props.gift.thumbnailUrl}
        alt={props.gift.productName}
        fill
        sizes="72px"
        className="object-cover"
        unoptimized
      />
    ) : (
      <GiftIcon size={32} />
    )}
  </div>
);

const GiftDateTile = (props: { giftedDate: string | null }) => {
  const [year, month, day] = (props.giftedDate ?? '').split('-');
  return (
    <div className="flex w-16 shrink-0 flex-col items-center rounded-2xl border border-gm-outline bg-gm-canvas py-2.5">
      <span className="text-[22px] leading-7 font-extrabold text-gm-ink">{day ?? '--'}</span>
      <span className="text-[11px] font-semibold text-gm-ink-muted">
        {month ? `TH ${Number(month)}` : ''}
      </span>
      <span className="sr-only">{year}</span>
    </div>
  );
};

const GiftHistoryItem = (props: {
  gift: RecipientGift;
  isSavedAgain: boolean;
  isBusy: boolean;
  onSaveAgain: () => void;
  onDelete: () => void;
}) => {
  const merchant = formatMerchantName(props.gift.merchantSource);
  return (
    <li className="flex flex-col gap-4 rounded-gm-card border border-gm-outline bg-gm-surface p-4 sm:flex-row sm:items-center sm:pr-5">
      <div className="flex items-center gap-4">
        <GiftDateTile giftedDate={props.gift.giftedDate} />
        <GiftThumbnail gift={props.gift} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {props.gift.occasion && (
          <Badge variant="neutral" className="self-start">
            {props.gift.occasion}
          </Badge>
        )}
        <Link
          href={`/kho-qua/${props.gift.productId}`}
          className="text-[15px] font-bold text-gm-ink hover:text-gm-primary"
        >
          {props.gift.productName}
        </Link>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-base font-extrabold text-gm-ink tabular-nums">
            {formatCurrencyVnd(props.gift.price)}
          </span>
          {merchant && (
            <span className="text-xs font-medium text-gm-ink-secondary">· {merchant}</span>
          )}
          {props.gift.giftedDate && (
            <span className="text-xs font-medium text-gm-ink-muted">
              · {formatGiftDate(props.gift.giftedDate)}
            </span>
          )}
        </div>
        {props.gift.notes && (
          <p className="font-serif text-[13px] text-gm-ink-secondary italic">
            “{props.gift.notes}”
          </p>
        )}
      </div>
      <div className="flex items-center gap-2 sm:flex-col sm:items-end">
        <SaveActionButton
          kind="recipient"
          isSaved={props.isSavedAgain}
          label={props.isSavedAgain ? 'Đang trong danh sách lưu' : 'Lưu để tặng lại'}
          disabled={props.isBusy || props.isSavedAgain}
          className="h-9 px-3.5 text-xs"
          onClick={props.onSaveAgain}
        />
        <IconButton
          icon="trash"
          label="Xoá khỏi lịch sử"
          size="sm"
          disabled={props.isBusy}
          onClick={props.onDelete}
        />
      </div>
    </li>
  );
};

/**
 * Tab "Lịch sử đã tặng": các món đã tặng nhóm theo năm, lọc theo năm, lưu để tặng lại.
 *
 * @param props - Món đã tặng, ID sản phẩm đang được lưu, món đang xử lý và các hàm thao tác.
 * @returns Danh sách lịch sử hoặc trạng thái trống.
 */
export const RecipientGiftHistoryTab = (props: {
  gifts: RecipientGift[];
  savedProductIds: Set<number>;
  busyGiftId: number | null;
  onSaveAgain: (gift: RecipientGift) => void;
  onDelete: (gift: RecipientGift) => void;
}) => {
  const [year, setYear] = useState<string | null>(null);
  const groups = groupGiftsByYear(props.gifts);
  const visibleGroups = year ? groups.filter((group) => group.year === year) : groups;

  if (props.gifts.length === 0) {
    return (
      <EmptyState
        title="Chưa có món nào đã tặng"
        description="Lưu quà ở tab Quà đã lưu, sau khi tặng bấm “Đánh dấu đã tặng” để ghi lại tại đây."
        mascotSize={120}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Chip
          tone="filter"
          isSelected={year === null}
          onClick={() => {
            setYear(null);
          }}
        >
          {`Tất cả (${props.gifts.length})`}
        </Chip>
        {groups.map((group) => (
          <Chip
            key={group.year}
            tone="filter"
            isSelected={year === group.year}
            onClick={() => {
              setYear(group.year);
            }}
          >
            {group.year}
          </Chip>
        ))}
      </div>

      {visibleGroups.map((group) => (
        <section key={group.year} className="flex flex-col gap-3">
          <h3 className="flex items-baseline gap-2 pt-1 text-lg font-extrabold text-gm-ink">
            {group.year}
            <span className="text-[13px] font-medium text-gm-ink-muted">
              · {group.items.length} món
            </span>
          </h3>
          <ul className="flex flex-col gap-3">
            {group.items.map((gift) => (
              <GiftHistoryItem
                key={gift.id}
                gift={gift}
                isSavedAgain={props.savedProductIds.has(gift.productId)}
                isBusy={props.busyGiftId === gift.id}
                onSaveAgain={() => {
                  props.onSaveAgain(gift);
                }}
                onDelete={() => {
                  props.onDelete(gift);
                }}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};
