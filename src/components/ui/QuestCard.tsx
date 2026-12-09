import type { ReactNode } from 'react';
import { Card } from './Card';

export type QuestRewardTone = 'neutral' | 'primary' | 'coin' | 'success' | 'navy';

export type QuestIconTone = 'coral' | 'amber' | 'mint' | 'sky' | 'lavender';

const REWARD_TONE_CLASSES: Record<QuestRewardTone, string> = {
  neutral: 'bg-gm-surface-muted text-gm-ink-secondary',
  primary: 'bg-gm-primary-soft text-gm-primary-ink',
  coin: 'bg-gm-coin-soft text-gm-coin-ink',
  success: 'bg-gm-success-soft text-gm-success',
  navy: 'bg-gm-ink text-gm-coin',
};

const QUEST_ICON_TONE_CLASSES: Record<QuestIconTone, string> = {
  coral: 'border-[#F5D0C8] bg-[#FFF0EC] text-gm-primary-ink',
  amber: 'border-[#F2DEC0] bg-[#FFF8E8] text-gm-coin-ink',
  mint: 'border-[#C9E5D4] bg-[#EEF8F2] text-gm-success',
  sky: 'border-[#CDE0F5] bg-[#EFF6FD] text-[#2F6FB3]',
  lavender: 'border-[#DDD3F5] bg-[#F5F1FD] text-[#6949B8]',
};

export type QuestCardProps = {
  icon: ReactNode;
  iconTone?: QuestIconTone;
  title: string;
  description: string;
  rewardLabel?: string;
  rewardTone?: QuestRewardTone;
  footerLeft: ReactNode;
  footerRight: ReactNode;
  className?: string;
};

/**
 * Thẻ nhiệm vụ hằng ngày tách biệt (Figma: `HomeDailyQuests` card).
 *
 * @param props - Icon tính năng màu, tông nền khung icon, tiêu đề, mô tả, nhãn thưởng và hai vùng chân thẻ.
 * @returns Thẻ nhiệm vụ gọn gàng với khoảng thở chuẩn Figma.
 */
export const QuestCard = (props: QuestCardProps) => {
  const rewardToneClass = REWARD_TONE_CLASSES[props.rewardTone ?? 'neutral'];
  const iconToneClass = QUEST_ICON_TONE_CLASSES[props.iconTone ?? 'coral'];

  return (
    <Card
      variant="default"
      padding="none"
      className={`group flex flex-col justify-between gap-3 px-5 py-4.5 ${props.className ?? ''}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            data-slot="quest-card-icon"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border transition-transform duration-200 group-hover:scale-105 ${iconToneClass}`}
          >
            {props.icon}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] leading-[21px] font-bold text-gm-ink">{props.title}</h3>
            <p className="text-xs leading-[18px] text-gm-ink-secondary">{props.description}</p>
          </div>
        </div>

        {props.rewardLabel && (
          <span
            className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] leading-4 font-bold whitespace-nowrap ${rewardToneClass}`}
          >
            {props.rewardLabel}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">{props.footerLeft}</div>
        <div className="shrink-0">{props.footerRight}</div>
      </div>
    </Card>
  );
};
