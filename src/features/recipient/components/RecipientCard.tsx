/**
 * RecipientCard — Thẻ tóm tắt một người nhận quà (Figma: U04 · Hồ sơ người nhận).
 *
 * Hiển thị avatar chữ cái đầu, quan hệ kèm ngày dịp sắp tới, sở thích và lối tắt gợi ý quà.
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';
import { Badge, Card, Chip, InitialsAvatar } from '@/components/ui';
import type { Recipient } from '../types';
import { formatOccasion, isOccasionUrgent } from '../utils/recipientOccasion';
import type { RecipientOccasion } from '../utils/recipientOccasion';
import {
  getInterestLabel,
  getRecipientInitial,
  getRelationshipLabel,
} from '../utils/recipientOptions';

/** Số sở thích tối đa hiện trên thẻ, phần còn lại gộp thành chip `+N` */
const MAX_VISIBLE_INTERESTS = 3;

const getGiftSuggestionHref = (recipient: Recipient) => {
  const relationshipLabel = getRelationshipLabel(recipient);
  const query =
    relationshipLabel && relationshipLabel !== recipient.name
      ? `Gợi ý quà cho ${recipient.name} (${relationshipLabel})`
      : `Gợi ý quà cho ${recipient.name}`;
  return `/goi-y-qua?q=${encodeURIComponent(query)}`;
};

/**
 * Thẻ người nhận trong lưới danh sách.
 *
 * @param props - Người nhận và dịp sắp tới của người đó.
 * @returns Thẻ người nhận.
 */
export const RecipientCard = (props: {
  recipient: Recipient;
  occasion: RecipientOccasion | null;
}) => {
  const interests = props.recipient.interestSlugs ?? [];
  const visibleInterests = interests.slice(0, MAX_VISIBLE_INTERESTS);
  const hiddenInterestCount = interests.length - visibleInterests.length;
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
          bgColor="var(--color-gm-primary-soft)"
          textColor="var(--color-gm-primary-ink)"
          alt={props.recipient.name}
          className="border-0! text-base! font-semibold!"
        />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <h2 className="w-full truncate text-base font-semibold text-gm-ink">
            {props.recipient.name}
          </h2>
          {metaLabel && (
            <span title={props.occasion ? formatOccasion(props.occasion) : undefined}>
              <Badge variant={isUrgent ? 'error' : 'primary'}>{metaLabel}</Badge>
            </span>
          )}
        </div>
      </div>

      {interests.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {visibleInterests.map((slug) => (
            <Chip key={slug}>{getInterestLabel(slug)}</Chip>
          ))}
          {hiddenInterestCount > 0 && <Chip tone="neutral">{`+${hiddenInterestCount}`}</Chip>}
        </div>
      ) : (
        <p className="text-sm text-gm-ink-muted">Chưa thêm sở thích</p>
      )}

      <Link
        href={getGiftSuggestionHref(props.recipient)}
        className="mt-auto inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gm-primary-soft text-sm font-semibold text-gm-primary-ink transition-colors hover:bg-gm-primary hover:text-white"
      >
        Gợi ý quà
        <AppIcon name="arrow-right" size={16} />
      </Link>
    </Card>
  );
};
