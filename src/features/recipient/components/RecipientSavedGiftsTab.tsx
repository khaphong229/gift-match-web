'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PlusIcon } from '@/components/icons';
import { Button, Chip, EmptyState, IconButton, ProductCard } from '@/components/ui';
import { formatMerchantName } from '@/features/wishlist/utils/wishlistPrice';
import type { RecipientGift } from '../types';

const ALL_OCCASIONS = 'all';

/**
 * Tab "Quà đã lưu": lưới món định tặng, lọc theo dịp, đánh dấu đã tặng hoặc bỏ lưu.
 *
 * @param props - Món đã lưu, tên người nhận, món đang xử lý và các hàm thao tác.
 * @returns Lưới quà đã lưu hoặc trạng thái trống.
 */
export const RecipientSavedGiftsTab = (props: {
  gifts: RecipientGift[];
  recipientName: string;
  busyGiftId: number | null;
  onMarkGifted: (gift: RecipientGift) => void;
  onRemove: (gift: RecipientGift) => void;
}) => {
  const [occasion, setOccasion] = useState(ALL_OCCASIONS);
  const occasions = [
    ...new Set(props.gifts.map((gift) => gift.occasion).filter((item) => item !== null)),
  ];
  const visibleGifts =
    occasion === ALL_OCCASIONS
      ? props.gifts
      : props.gifts.filter((gift) => gift.occasion === occasion);

  if (props.gifts.length === 0) {
    return (
      <EmptyState
        title={`Chưa lưu món nào cho ${props.recipientName}`}
        description="Ở Kho quà hoặc kết quả gợi ý của GiGi, bấm “Lưu để tặng” rồi chọn người nhận."
        mascotSize={120}
        extraContent={
          <Button variant="primary" href="/kho-qua">
            Khám phá Kho quà
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Chip
            tone="filter"
            isSelected={occasion === ALL_OCCASIONS}
            onClick={() => {
              setOccasion(ALL_OCCASIONS);
            }}
          >
            {`Tất cả (${props.gifts.length})`}
          </Chip>
          {occasions.map((item) => (
            <Chip
              key={item}
              tone="filter"
              isSelected={occasion === item}
              onClick={() => {
                setOccasion(item);
              }}
            >
              {item}
            </Chip>
          ))}
        </div>
        <p className="text-[13px] font-medium text-gm-ink-muted">
          {`Quà lưu riêng cho ${props.recipientName} — không hiện trên danh sách ước công khai của bạn.`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {visibleGifts.map((gift, index) => {
          const isBusy = props.busyGiftId === gift.id;
          return (
            <ProductCard
              key={gift.id}
              id={String(gift.productId)}
              title={gift.productName}
              price={gift.price}
              imageUrl={gift.thumbnailUrl ?? undefined}
              merchantName={formatMerchantName(gift.merchantSource)}
              deliveryBadge={gift.occasion ?? undefined}
              matchScore={gift.matchScore ?? undefined}
              hideWishlistButton
              bgIndex={index}
              className={isBusy ? 'pointer-events-none opacity-60' : undefined}
              footerAction={
                <div className="flex items-center gap-2">
                  <Button
                    variant="accent"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      props.onMarkGifted(gift);
                    }}
                  >
                    ✓ Đánh dấu đã tặng
                  </Button>
                  <IconButton
                    icon="trash"
                    label="Bỏ lưu"
                    size="sm"
                    onClick={() => {
                      props.onRemove(gift);
                    }}
                  />
                </div>
              }
            />
          );
        })}
        <Link
          href="/kho-qua"
          className="flex min-h-60 flex-col items-center justify-center gap-2.5 rounded-gm-card border-[1.5px] border-dashed border-gm-outline bg-gm-surface-muted p-6 text-center transition-colors hover:border-gm-primary"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-gm-primary-soft text-gm-primary">
            <PlusIcon size={22} />
          </span>
          <span className="text-[15px] font-bold text-gm-ink">{`Lưu thêm quà cho ${props.recipientName}`}</span>
          <span className="max-w-60 text-xs text-gm-ink-muted">
            Từ Kho quà hoặc kết quả gợi ý của GiGi, chọn “Lưu để tặng”.
          </span>
        </Link>
      </div>
    </div>
  );
};
