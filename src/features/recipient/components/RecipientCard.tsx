/**
 * RecipientCard — Thẻ tóm tắt một người nhận quà (Figma: U04 · Người nhận).
 *
 * Hiển thị avatar, quan hệ, sở thích, điều cần tránh, dịp sắp tới và lối tắt gợi ý quà.
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';
import { Chip, InitialsAvatar } from '@/components/ui';
import type { Recipient } from '../types';
import { formatOccasion, isOccasionUrgent } from '../utils/recipientOccasion';
import type { RecipientOccasion } from '../utils/recipientOccasion';
import {
  getAvoidLabel,
  getInterestLabel,
  getRecipientAvatarColors,
  getRecipientInitials,
  getRecipientSummary,
  getRelationshipLabel,
} from '../utils/recipientOptions';

const OUTLINE_LINK_CLASS =
  'inline-flex h-11 items-center justify-center rounded-full border-[1.5px] border-[#C9C5BD] bg-white px-4.5 text-[15px] font-semibold text-gm-ink transition-colors hover:border-gm-ink-muted hover:bg-gm-canvas';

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
 * @param props - Người nhận, dịp sắp tới và vị trí trong danh sách (để chọn màu avatar).
 * @returns Thẻ người nhận.
 */
export const RecipientCard = (props: {
  recipient: Recipient;
  occasion: RecipientOccasion | null;
  index: number;
}) => {
  const avatarColors = getRecipientAvatarColors(props.index);
  const interests = props.recipient.interestSlugs ?? [];
  const avoids = props.recipient.avoidSlugs ?? [];
  const isUrgent = props.occasion ? isOccasionUrgent(props.occasion) : false;

  return (
    <article className="flex w-full flex-col gap-4 rounded-[28px] border border-gm-outline bg-white p-6 shadow-[0_8px_24px_rgba(20,33,61,0.08)]">
      <div className="flex items-center gap-3.5">
        <InitialsAvatar
          initials={getRecipientInitials(props.recipient.name)}
          size="lg"
          bgColor={avatarColors.background}
          textColor={avatarColors.text}
          alt={props.recipient.name}
          className="border-0! text-xs!"
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl leading-[1.3] font-semibold text-gm-ink">
            {props.recipient.name}
          </h2>
          <p className="truncate text-sm text-gm-ink-muted">
            {getRecipientSummary(props.recipient)}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm text-gm-ink-secondary">Sở thích</p>
        {interests.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {interests.map((slug) => (
              <Chip key={slug} tone="neutral">
                {getInterestLabel(slug)}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gm-ink-muted">Chưa thêm sở thích</p>
        )}
      </div>

      {avoids.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-gm-ink-muted">Tránh:</span>
          {avoids.map((slug) => (
            <span
              key={slug}
              className="rounded-full bg-[#FBE4E2] px-2.5 py-1 text-xs font-semibold text-[#A8322F]"
            >
              {getAvoidLabel(slug)}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-col gap-4 border-t border-gm-outline pt-4">
        <p
          className={`flex items-center gap-2 text-sm ${isUrgent ? 'text-[#A8322F]' : 'text-gm-ink-secondary'}`}
        >
          <AppIcon name="calendar" size={18} className="shrink-0 text-gm-primary-ink" />
          {props.occasion ? formatOccasion(props.occasion) : 'Chưa có dịp sắp tới'}
        </p>
        <div className="flex gap-2.5">
          <Link
            href={getGiftSuggestionHref(props.recipient)}
            className={`flex-1 ${OUTLINE_LINK_CLASS}`}
          >
            Gợi ý quà
          </Link>
          <Link href="/danh-sach-uoc" className={OUTLINE_LINK_CLASS}>
            Wishlist
          </Link>
        </div>
      </div>
    </article>
  );
};
