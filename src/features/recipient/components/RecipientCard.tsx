/**
 * RecipientCard — Thẻ tóm tắt một người nhận quà (Figma: U04 · Hồ sơ người nhận).
 *
 * Hiển thị avatar chữ cái đầu, quan hệ kèm ngày dịp sắp tới, sở thích, nút sửa / xoá và lối tắt gợi ý quà.
 */

import { Badge, Button, Card, Chip, IconButton, InitialsAvatar } from '@/components/ui';
import type { Recipient } from '../types';
import { formatOccasion, isOccasionUrgent } from '../utils/recipientOccasion';
import type { RecipientOccasion } from '../utils/recipientOccasion';
import {
  getAvoidLabel,
  getInterestLabel,
  getRecipientInitial,
  getRelationshipLabel,
} from '../utils/recipientOptions';

/** Số sở thích tối đa hiện trên thẻ, phần còn lại gộp thành chip `+N` */
const MAX_VISIBLE_INTERESTS = 3;

/** Số điều cần tránh tối đa hiện trên thẻ */
const MAX_VISIBLE_AVOIDS = 2;

const getGiftSuggestionHref = (recipient: Recipient) => {
  const relationshipLabel = getRelationshipLabel(recipient);
  const query =
    relationshipLabel && relationshipLabel !== recipient.name
      ? `Gợi ý quà cho ${recipient.name} (${relationshipLabel})`
      : `Gợi ý quà cho ${recipient.name}`;
  return `/goi-y-qua?recipientId=${encodeURIComponent(recipient.id)}&q=${encodeURIComponent(query)}`;
};

const getUrgentCountdownLabel = (occasion: RecipientOccasion) =>
  occasion.daysLeft === 0 ? 'Hôm nay' : `Còn ${occasion.daysLeft} ngày`;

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
  const visibleInterests = interests.slice(0, MAX_VISIBLE_INTERESTS);
  const hiddenInterests = interests.slice(MAX_VISIBLE_INTERESTS);
  const visibleAvoids = avoids.slice(0, MAX_VISIBLE_AVOIDS);
  const isUrgent = props.occasion ? isOccasionUrgent(props.occasion) : false;
  const metaLabel = [getRelationshipLabel(props.recipient), props.occasion?.date]
    .filter(Boolean)
    .join(' • ');
  const hasMeta = Boolean(metaLabel) || (isUrgent && props.occasion !== null);

  return (
    <Card
      as="article"
      variant="interactive"
      radius="lg"
      padding="md"
      className="flex w-full flex-col gap-3.5"
    >
      <div className="flex items-start gap-3">
        <InitialsAvatar
          initials={getRecipientInitial(props.recipient.name)}
          size="md"
          bgColor="#FDE8E1"
          textColor="#D95D4C"
          alt={props.recipient.name}
          className="h-11 w-11 border-0 text-base"
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <h2 className="w-full truncate text-[15px] leading-[22px] font-bold text-gm-ink">
            {props.recipient.name}
          </h2>
          {hasMeta && (
            <div
              title={props.occasion ? formatOccasion(props.occasion) : undefined}
              className="flex flex-wrap items-center gap-1.5"
            >
              {metaLabel && <Badge variant="primary">{metaLabel}</Badge>}
              {isUrgent && props.occasion && (
                <Badge variant="warning">{getUrgentCountdownLabel(props.occasion)}</Badge>
              )}
            </div>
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
        <div className="flex flex-wrap gap-1.5">
          {visibleInterests.map((label) => (
            <Chip key={label} tone="filter" className="py-1 text-xs">
              {label}
            </Chip>
          ))}
          {hiddenInterests.length > 0 && (
            <Chip tone="filter" className="py-1 text-xs">
              <span title={hiddenInterests.join(', ')}>{`+${hiddenInterests.length}`}</span>
            </Chip>
          )}
          {visibleAvoids.map((label) => (
            <Chip key={`avoid-${label}`} tone="muted" className="py-1 text-xs">
              {`Tránh: ${label}`}
            </Chip>
          ))}
        </div>
      )}

      <Button
        href={getGiftSuggestionHref(props.recipient)}
        variant="accent"
        size="md"
        fullWidth
        className="mt-auto"
      >
        Gợi ý quà →
      </Button>
    </Card>
  );
};
