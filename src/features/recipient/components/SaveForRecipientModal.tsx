'use client';

import { useState } from 'react';
import { CheckIcon, GiftIcon, PlusIcon } from '@/components/icons';
import { Badge, Button, Chip, InitialsAvatar, Modal, toast } from '@/components/ui';
import { normalizeApiError } from '@/libs/AxiosClient';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { recipientGiftApi } from '../services/recipientGiftApi';
import type { ProductRecipientGiftStatus, Recipient, RecipientGiftProductSnapshot } from '../types';
import { formatGiftDate, GIFT_OCCASION_OPTIONS } from '../utils/recipientGift';
import { getRecipientInitial, getRelationshipLabel } from '../utils/recipientOptions';

const RecipientOption = (props: {
  recipient: Recipient;
  isChecked: boolean;
  isSaved: boolean;
  lastGiftedDate?: string;
  onToggle: () => void;
}) => {
  const isNew = props.isChecked && !props.isSaved;
  return (
    <li>
      <label
        className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left transition-colors has-focus-visible:ring-2 has-focus-visible:ring-gm-primary/40 ${
          props.isChecked
            ? 'border-gm-primary bg-gm-primary-soft'
            : 'border-gm-outline bg-gm-surface hover:border-gm-primary/50'
        }`}
      >
        <input
          type="checkbox"
          checked={props.isChecked}
          onChange={props.onToggle}
          className="sr-only"
        />
        <span
          className={`flex size-5.5 shrink-0 items-center justify-center rounded-md border ${
            props.isChecked
              ? 'border-gm-primary bg-gm-primary text-white'
              : 'border-gm-outline bg-gm-surface'
          }`}
        >
          {props.isChecked && <CheckIcon size={14} />}
        </span>
        <InitialsAvatar
          initials={getRecipientInitial(props.recipient.name)}
          size="md"
          bgColor={props.isChecked ? '#FFFFFF' : '#FDE8E1'}
          textColor="#D95D4C"
          className="border-0"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[15px] font-bold text-gm-ink">{props.recipient.name}</span>
          <span className="truncate text-xs font-medium text-gm-ink-secondary">
            {getRelationshipLabel(props.recipient)}
          </span>
          {props.lastGiftedDate && (
            <span className="text-xs font-semibold text-gm-warning">
              {`⚠ Đã tặng món này ngày ${formatGiftDate(props.lastGiftedDate)}`}
            </span>
          )}
        </span>
        {props.isSaved && props.isChecked && <Badge variant="success">✓ Đã lưu</Badge>}
        {isNew && <Badge variant="neutral">Mới chọn</Badge>}
        {props.isSaved && !props.isChecked && <Badge variant="error">Sẽ bỏ lưu</Badge>}
      </label>
    </li>
  );
};

/**
 * Nội dung popup; tách riêng để lựa chọn được khởi tạo lại mỗi lần mở.
 *
 * @param props - Sản phẩm, người nhận, trạng thái sản phẩm và các hàm đóng / báo đã lưu.
 * @returns Modal chọn người nhận.
 */
const SaveForRecipientForm = (props: {
  product: RecipientGiftProductSnapshot;
  recipients: Recipient[];
  status: ProductRecipientGiftStatus;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const savedIds = Object.keys(props.status.savedGiftIdByRecipient);
  const [selectedIds, setSelectedIds] = useState<string[]>(savedIds);
  const [occasion, setOccasion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toAdd = props.recipients.filter(
    (recipient) => selectedIds.includes(recipient.id) && !savedIds.includes(recipient.id),
  );
  const toRemove = props.recipients.filter(
    (recipient) => !selectedIds.includes(recipient.id) && savedIds.includes(recipient.id),
  );
  const hasChanges = toAdd.length > 0 || toRemove.length > 0;
  const submitLabel =
    toRemove.length === 0 && toAdd.length > 0
      ? `Lưu cho ${toAdd.map((recipient) => recipient.name).join(', ')}`
      : 'Lưu thay đổi';

  const toggle = (recipientId: string) => {
    setSelectedIds((current) =>
      current.includes(recipientId)
        ? current.filter((id) => id !== recipientId)
        : [...current, recipientId],
    );
  };

  const submit = async () => {
    setIsSubmitting(true);
    const results = await Promise.allSettled([
      ...toAdd.map(async (recipient) => {
        await recipientGiftApi.save(recipient.id, {
          productId: props.product.productId,
          occasion: occasion || undefined,
          source: 'CATALOG',
        });
      }),
      ...toRemove.map(async (recipient) => {
        await recipientGiftApi.remove(
          recipient.id,
          props.status.savedGiftIdByRecipient[recipient.id] ?? 0,
        );
      }),
    ]);
    setIsSubmitting(false);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed) {
      toast.error('Chưa lưu được hết', { message: normalizeApiError(failed.reason).message });
    } else if (toAdd.length > 0) {
      toast.success(`Đã lưu cho ${toAdd.map((recipient) => recipient.name).join(', ')}`, {
        message: 'Xem trong tab Quà đã lưu của từng người nhận.',
      });
    } else {
      toast.success('Đã bỏ lưu');
    }
    props.onSaved();
    props.onClose();
  };

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="sm"
      title="Lưu để tặng ai?"
      subtitle="Món quà sẽ nằm trong tab “Quà đã lưu” của người bạn chọn."
      closeOnBackdrop={!isSubmitting}
      footer={
        <div className="flex items-center gap-2.5">
          <span className="flex-1 text-xs text-gm-ink-muted">Bỏ chọn người đã lưu = bỏ lưu.</span>
          <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={props.onClose}>
            Huỷ
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!hasChanges}
            isLoading={isSubmitting}
            loadingText="Đang lưu..."
            onClick={() => {
              void submit();
            }}
          >
            {submitLabel}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-2xl border border-gm-outline bg-gm-canvas p-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary">
            <GiftIcon size={24} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-bold text-gm-ink">
              {props.product.productName}
            </span>
            <span className="text-[13px] font-semibold text-gm-ink-secondary">
              {formatCurrencyVnd(props.product.price)}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-[13px] font-bold text-gm-ink-muted">
            {`Người nhận của bạn (${props.recipients.length})`}
          </span>
          <ul className="flex flex-col gap-2.5">
            {props.recipients.map((recipient) => (
              <RecipientOption
                key={recipient.id}
                recipient={recipient}
                isChecked={selectedIds.includes(recipient.id)}
                isSaved={savedIds.includes(recipient.id)}
                lastGiftedDate={props.status.lastGiftedDateByRecipient[recipient.id]}
                onToggle={() => {
                  toggle(recipient.id);
                }}
              />
            ))}
          </ul>
          <Button
            variant="ghost"
            size="sm"
            href="/nguoi-nhan/them"
            leftIcon={<PlusIcon size={16} />}
            className="self-start"
          >
            Thêm người nhận mới
          </Button>
        </div>

        {toAdd.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-bold text-gm-ink-muted">Dịp tặng (tuỳ chọn)</span>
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
        )}
      </div>
    </Modal>
  );
};

/**
 * Popup "Lưu để tặng ai?" (Figma 222:7031): chọn nhiều người nhận, hiện ai đã lưu
 * và cảnh báo khi món đã từng được tặng cho người đó.
 *
 * @param props - Trạng thái mở, sản phẩm, người nhận, trạng thái sản phẩm và các hàm đóng / báo đã lưu.
 * @returns Modal khi đang mở.
 */
export const SaveForRecipientModal = (props: {
  isOpen: boolean;
  product: RecipientGiftProductSnapshot;
  recipients: Recipient[];
  status: ProductRecipientGiftStatus;
  onClose: () => void;
  onSaved: () => void;
}) => {
  if (!props.isOpen) {
    return null;
  }
  return (
    <SaveForRecipientForm
      product={props.product}
      recipients={props.recipients}
      status={props.status}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  );
};
