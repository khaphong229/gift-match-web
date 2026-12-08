/**
 * RecipientCard — Thẻ tóm tắt một người nhận quà (Figma: U04 · Hồ sơ người nhận).
 *
 * Hiển thị avatar chữ cái đầu, quan hệ kèm ngày dịp sắp tới, sở thích, nút sửa / xoá và lối tắt gợi ý quà.
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';
import { Card, Chip, IconButton, InitialsAvatar } from '@/components/ui';
import type { Recipient } from '../types';
import { formatOccasion, isOccasionUrgent } from '../utils/recipientOccasion';
import type { RecipientOccasion } from '../utils/recipientOccasion';
import {
  getAvoidLabel,
  getInterestLabel,
  getRecipientInitial,
  getRelationshipLabel,
} from '../utils/recipientOptions';

/** Số mục tối đa hiện trên mỗi dòng của thẻ, phần còn lại gộp thành chip `+N` */
const MAX_VISIBLE_TAGS = 3;

/**
 * Một dòng nhãn + chip (Sở thích / Cần tránh) trên thẻ người nhận.
 *
 * @param props - Tên dòng, danh sách nhãn, icon đặt trước mỗi chip (nếu có).
 * @returns Dòng chip có nhãn, gộp phần dư thành `+N`.
 */
const TagRow = (props: { title: string; labels: string[]; icon?: React.ReactNode }) => {
  const visible = props.labels.slice(0, MAX_VISIBLE_TAGS);
  const hiddenCount = props.labels.length - visible.length;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-gm-ink-muted">{props.title}</span>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((label) => (
          <Chip key={label} tone="neutral" icon={props.icon}>
            {label}
          </Chip>
        ))}
        {hiddenCount > 0 && (
          <Chip tone="neutral">
            <span title={props.labels.slice(MAX_VISIBLE_TAGS).join(', ')}>{`+${hiddenCount}`}</span>
          </Chip>
        )}
      </div>
    </div>
  );
};

const getGiftSuggestionHref = (recipient: Recipient, occasion: RecipientOccasion | null) => {
  const params = new URLSearchParams({ recipientId: recipient.id });

  if (occasion) {
    const occasionLabel = occasion.label.toLocaleLowerCase('vi-VN');
    let matchingOccasion = occasion.label;
    if (occasionLabel.includes('sinh nhật')) {
      matchingOccasion = 'Sinh nhật';
    } else if (occasionLabel.includes('20/10')) {
      matchingOccasion = '20/10';
    } else if (occasionLabel.includes('8/3')) {
      matchingOccasion = '8/3';
    } else if (occasionLabel.includes('20/11')) {
      matchingOccasion = '20/11';
    } else if (occasionLabel.includes('kỷ niệm')) {
      matchingOccasion = 'Kỷ niệm';
    }
    params.set('occasion', matchingOccasion);
    params.set('occasionDate', occasion.date);
  }

  return `/goi-y-qua?${params.toString()}`;
};

/**
 * Thẻ người nhận trong lưới danh sách.
 *
 * @param props - Người nhận, dịp sắp tới của người đó và hàm mở hộp thoại xoá.
 * @returns Thẻ người nhận.
 */
export const RecipientCard = (props: {
  recipient: Recipient;
  occasion: RecipientOccasion | null;
  onDelete: () => void;
}) => {
  const interests = (props.recipient.interestSlugs ?? []).map(getInterestLabel);
  const avoids = (props.recipient.avoidSlugs ?? []).map(getAvoidLabel);
  const isUrgent = props.occasion ? isOccasionUrgent(props.occasion) : false;
  const metaLabel = [getRelationshipLabel(props.recipient), props.occasion?.date]
    .filter(Boolean)
    .join(' • ');

  return (
    <Card as="article" padding="md" className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-3">
        <InitialsAvatar
          initials={getRecipientInitial(props.recipient.name)}
          size="md"
          bgColor="var(--color-gm-surface-muted)"
          textColor="var(--color-gm-ink-secondary)"
          alt={props.recipient.name}
          className="border-0! text-base! font-semibold!"
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <h2 className="w-full truncate text-base font-semibold text-gm-ink">
            {props.recipient.name}
          </h2>
          {metaLabel && (
            // Chữ thường màu phụ; chỉ tô đỏ khi dịp sắp tới đang gần
            <p
              title={props.occasion ? formatOccasion(props.occasion) : undefined}
              className={`text-sm ${isUrgent ? 'font-semibold text-gm-error' : 'text-gm-ink-muted'}`}
            >
              {metaLabel}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1 self-start">
          <IconButton
            icon="edit"
            label={`Sửa ${props.recipient.name}`}
            size="sm"
            href={`/nguoi-nhan/${props.recipient.id}/sua`}
          />
          <IconButton
            icon="trash"
            label={`Xoá ${props.recipient.name}`}
            size="sm"
            onClick={props.onDelete}
          />
        </div>
      </div>

      {interests.length === 0 && avoids.length === 0 ? (
        <p className="text-sm text-gm-ink-muted">Chưa thêm sở thích và điều cần tránh</p>
      ) : (
        <div className="flex flex-col gap-3">
          {interests.length > 0 && <TagRow title="Sở thích" labels={interests} />}
          {avoids.length > 0 && (
            <TagRow
              title="Cần tránh"
              labels={avoids}
              icon={<AppIcon name="x" size={12} className="text-gm-error" />}
            />
          )}
        </div>
      )}

      <Link
        href={getGiftSuggestionHref(props.recipient, props.occasion)}
        className="mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gm-primary-soft text-sm font-semibold text-gm-primary-ink transition-colors hover:bg-gm-primary hover:text-white"
      >
        Gợi ý quà
        <AppIcon name="arrow-right" size={16} />
      </Link>
    </Card>
  );
};
