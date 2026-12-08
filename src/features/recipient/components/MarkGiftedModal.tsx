'use client';

import { useState } from 'react';
import { Button, Chip, DatePicker, Modal, TextField } from '@/components/ui';
import type { MarkRecipientGiftGiftedPayload, RecipientGift } from '../types';
import { GIFT_OCCASION_OPTIONS, getTodayDateString } from '../utils/recipientGift';

/**
 * Form trong modal; tách riêng để mỗi lần mở với món khác thì state được khởi tạo lại theo `key`.
 *
 * @param props - Món quà, người nhận, trạng thái gửi và các hàm đóng / xác nhận.
 * @returns Nội dung và chân modal.
 */
const MarkGiftedForm = (props: {
  gift: RecipientGift;
  recipientName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: MarkRecipientGiftGiftedPayload) => void;
}) => {
  const [giftedDate, setGiftedDate] = useState(getTodayDateString());
  const [price, setPrice] = useState(String(props.gift.price));
  const [occasion, setOccasion] = useState(props.gift.occasion ?? '');
  const [notes, setNotes] = useState('');
  const priceNumber = Number(price);
  const isValid = giftedDate !== '' && Number.isFinite(priceNumber) && priceNumber >= 0;

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="sm"
      title="Đánh dấu đã tặng"
      subtitle={`${props.gift.productName} · cho ${props.recipientName}`}
      closeOnBackdrop={!props.isSubmitting}
      footer={
        <div className="flex justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={props.isSubmitting}
            onClick={props.onClose}
          >
            Huỷ
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!isValid}
            isLoading={props.isSubmitting}
            loadingText="Đang lưu..."
            onClick={() => {
              props.onSubmit({
                giftedDate,
                price: priceNumber,
                occasion: occasion || undefined,
                notes: notes.trim() || undefined,
              });
            }}
          >
            Xác nhận đã tặng
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-gm-ink">Ngày tặng</span>
          <DatePicker
            value={giftedDate}
            onChange={setGiftedDate}
            ariaLabel="Ngày tặng"
            variant="rounded"
            disableFuture
          />
        </div>
        <TextField
          id="mark-gifted-price"
          label="Giá thực trả (đ)"
          type="number"
          inputMode="numeric"
          shape="rounded"
          value={price}
          helperText="Mặc định là giá lúc lưu."
          onChange={(event) => {
            setPrice(event.target.value);
          }}
        />
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-gm-ink">Dịp tặng</span>
          <div className="flex flex-wrap gap-2">
            {GIFT_OCCASION_OPTIONS.map((option) => (
              <Chip
                key={option}
                tone="filter"
                isSelected={occasion === option}
                onClick={() => {
                  setOccasion(occasion === option ? '' : option);
                }}
              >
                {option}
              </Chip>
            ))}
          </div>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-gm-ink">
          Ghi chú (tuỳ chọn)
          <textarea
            value={notes}
            maxLength={500}
            rows={3}
            placeholder={`Ví dụ: ${props.recipientName} dùng mỗi sáng`}
            onChange={(event) => {
              setNotes(event.target.value);
            }}
            className="resize-none rounded-xl border border-gm-outline px-3.5 py-2.5 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary"
          />
        </label>
      </div>
    </Modal>
  );
};

/**
 * Modal chuyển một món đã lưu sang lịch sử đã tặng.
 *
 * @param props - Món đang chọn (hoặc `null` khi đóng), tên người nhận và hàm xác nhận.
 * @returns Modal khi có món được chọn.
 */
export const MarkGiftedModal = (props: {
  gift: RecipientGift | null;
  recipientName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: MarkRecipientGiftGiftedPayload) => void;
}) => {
  if (!props.gift) {
    return null;
  }
  return (
    <MarkGiftedForm
      key={props.gift.id}
      gift={props.gift}
      recipientName={props.recipientName}
      isSubmitting={props.isSubmitting}
      onClose={props.onClose}
      onSubmit={props.onSubmit}
    />
  );
};
