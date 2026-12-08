import { Badge, Button, Card, Chip, InitialsAvatar } from '@/components/ui';
import type { Recipient } from '../types';
import { formatCompactVnd } from '../utils/recipientGift';
import type { RecipientOccasion } from '../utils/recipientOccasion';
import {
  getAvoidLabel,
  getGiftSuggestionHref,
  getInterestLabel,
  getRecipientInitial,
  getRelationshipLabel,
} from '../utils/recipientOptions';

const StatTile = (props: { value: string; label: string }) => (
  <div className="flex min-w-24 flex-col gap-0.5 rounded-2xl border border-gm-outline bg-gm-canvas px-4 py-3">
    <span className="text-[22px] leading-7 font-extrabold text-gm-ink">{props.value}</span>
    <span className="text-xs font-medium text-gm-ink-muted">{props.label}</span>
  </div>
);

/**
 * Thẻ đầu trang chi tiết người nhận: thông tin hồ sơ, số liệu quà và lối tắt gợi ý / sửa.
 *
 * @param props - Người nhận, dịp sắp tới và số liệu quà.
 * @returns Thẻ hồ sơ người nhận.
 */
export const RecipientProfileCard = (props: {
  recipient: Recipient;
  occasion: RecipientOccasion | null;
  giftedCount: number;
  savedCount: number;
  totalSpent: number;
}) => {
  const relationship = getRelationshipLabel(props.recipient);
  const badgeLabel = [relationship, props.occasion?.label].filter(Boolean).join(' • ');
  const interests = (props.recipient.interestSlugs ?? []).map(getInterestLabel);
  const avoids = (props.recipient.avoidSlugs ?? []).map(getAvoidLabel);

  return (
    <Card radius="lg" padding="lg" className="flex flex-col gap-5 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <InitialsAvatar
          initials={getRecipientInitial(props.recipient.name)}
          size="lg"
          bgColor="#FDE8E1"
          textColor="#D95D4C"
          alt={props.recipient.name}
          className="size-18 border-0 text-[28px]"
        />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-gm-ink">
              {props.recipient.name}
            </h1>
            {badgeLabel && <Badge variant="primary">{badgeLabel}</Badge>}
          </div>
          {avoids.length > 0 && (
            <p className="text-[13px] font-medium text-gm-ink-muted">{`Tránh: ${avoids.join(', ')}`}</p>
          )}
          {interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {interests.slice(0, 4).map((label) => (
                <Chip key={label} tone="filter" className="py-1 text-xs">
                  {label}
                </Chip>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto">
        <StatTile value={String(props.giftedCount)} label="Quà đã tặng" />
        <StatTile value={String(props.savedCount)} label="Quà đã lưu" />
        <StatTile value={formatCompactVnd(props.totalSpent)} label="Đã chi tặng quà" />
      </div>

      <div className="flex gap-2 lg:flex-col lg:items-end">
        <Button variant="primary" href={getGiftSuggestionHref(props.recipient)}>
          {`Gợi ý quà cho ${props.recipient.name} →`}
        </Button>
        <Button variant="secondary" size="sm" href={`/nguoi-nhan/${props.recipient.id}/sua`}>
          Sửa hồ sơ
        </Button>
      </div>
    </Card>
  );
};
