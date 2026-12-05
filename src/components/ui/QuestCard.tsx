import type { ReactNode } from 'react';
import { Card } from './Card';

export type QuestRewardTone = 'neutral' | 'primary' | 'coin' | 'success' | 'navy';

const REWARD_TONE_CLASSES: Record<QuestRewardTone, string> = {
  neutral: 'bg-gm-surface-muted text-gm-ink-secondary',
  primary: 'bg-gm-primary-soft text-gm-primary-ink',
  coin: 'bg-gm-coin-soft text-gm-coin-ink',
  success: 'bg-gm-success-soft text-gm-success',
  navy: 'bg-gm-ink text-gm-coin',
};

export type QuestCardProps = {
  icon: ReactNode;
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
 * @param props - Icon nét mảnh, tiêu đề, mô tả, nhãn thưởng và hai vùng chân thẻ.
 * @returns Thẻ nhiệm vụ gọn gàng với khoảng thở chuẩn Figma.
 */
export const QuestCard = (props: QuestCardProps) => {
  const rewardToneClass = REWARD_TONE_CLASSES[props.rewardTone ?? 'neutral'];

  return (
    <Card
      variant="default"
      padding="none"
      className={`flex flex-col justify-between gap-3.5 px-5.5 py-5 ${props.className ?? ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gm-primary-soft text-gm-primary-ink">
            {props.icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-[15px] leading-[22px] font-bold text-gm-ink">{props.title}</h3>
            <p className="text-xs leading-[18px] text-gm-ink-secondary">{props.description}</p>
          </div>
        </div>

        {props.rewardLabel && (
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] leading-4 font-bold ${rewardToneClass}`}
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
