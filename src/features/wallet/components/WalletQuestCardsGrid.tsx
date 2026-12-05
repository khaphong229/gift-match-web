'use client';

import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';
import type { QuestRewardTone } from '@/components/ui';
import { Button, QuestCard } from '@/components/ui';
import type { CheckinRewardPolicyDto, WalletModalType } from '@/features/wallet/types/wallet.types';
import { DailyCheckinQuestCard } from './DailyCheckinQuestCard';

type SecondaryQuestItem = {
  slug: WalletModalType;
  icon: AppIconName;
  title: string;
  description: string;
  rewardLabel: string;
  rewardTone: QuestRewardTone;
  footerHint?: string;
  actionLabel: string;
};

/**
 * Renders the 5-card daily quest section on `/vi-xu` (Daily Streak Check-in spanning full width
 * followed by Lucky Spin, Gift Swipe, Watch Video, and Friend Referral `QuestCard` items).
 *
 * @param props - Live streak/spin state, check-in loading flag, and central modal coordinator callbacks.
 * @returns Quest section with all 5 interactive quest cards.
 */
export const WalletQuestCardsGrid = (props: {
  currentStreak: number;
  nextStreakDay: number;
  todayCheckedIn: boolean;
  streakBroken: boolean;
  todayRewardCoins: number;
  rewardPolicy: CheckinRewardPolicyDto | null;
  todaySpinsLeft: number;
  isSubmittingCheckin: boolean;
  onCheckin: () => void;
  onOpenModal: (slug: WalletModalType) => void;
}) => {
  const secondaryQuests: SecondaryQuestItem[] = [
    {
      slug: 'lucky-spin',
      icon: 'wheel',
      title: 'Vòng quay may mắn GiGi',
      description: 'Quay thưởng mỗi ngày để nhận xu và voucher ưu đãi.',
      rewardLabel: `Còn ${props.todaySpinsLeft} lượt hôm nay`,
      rewardTone: 'primary',
      footerHint: props.todaySpinsLeft > 0 ? undefined : 'Làm mới lượt miễn phí mỗi ngày',
      actionLabel: 'Mở vòng quay',
    },
    {
      slug: 'swipe',
      icon: 'gift',
      title: 'Lướt quà nhận xu',
      description: 'Khám phá gợi ý quà tặng và tích lũy xu theo phiên xem.',
      rewardLabel: 'Nhiệm vụ tương tác',
      rewardTone: 'success',
      actionLabel: 'Bắt đầu lướt quà',
    },
    {
      slug: 'video',
      icon: 'play',
      title: 'Xem video nhận xu',
      description: 'Xem video từ đối tác để nhận thêm xu thưởng.',
      rewardLabel: 'Tối đa 5 lượt/ngày',
      rewardTone: 'navy',
      footerHint: 'Cộng xu sau khi xem đủ giây',
      actionLabel: 'Xem video ngay',
    },
    {
      slug: 'referral',
      icon: 'users',
      title: 'Mời bạn bè nhận xu',
      description: 'Mời bạn tham gia GiftMatch để cùng tích lũy xu thưởng.',
      rewardLabel: 'Thưởng đôi +50 Xu',
      rewardTone: 'coin',
      actionLabel: 'Lấy mã giới thiệu',
    },
  ];

  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-xl font-bold text-gm-ink sm:text-2xl">Nhiệm vụ nhận xu mỗi ngày</h2>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <DailyCheckinQuestCard
          currentStreak={props.currentStreak}
          nextStreakDay={props.nextStreakDay}
          todayCheckedIn={props.todayCheckedIn}
          streakBroken={props.streakBroken}
          todayRewardCoins={props.todayRewardCoins}
          rewardPolicy={props.rewardPolicy}
          isSubmitting={props.isSubmittingCheckin}
          onCheckin={props.onCheckin}
          onOpenCalendar={() => {
            props.onOpenModal('checkin');
          }}
          className="md:col-span-2"
        />

        {secondaryQuests.map((quest) => (
          <QuestCard
            key={quest.slug}
            icon={<AppIcon name={quest.icon} size={20} />}
            title={quest.title}
            description={quest.description}
            rewardLabel={quest.rewardLabel}
            rewardTone={quest.rewardTone}
            footerLeft={
              quest.footerHint ? (
                <span className="text-xs font-medium text-gm-ink-muted">{quest.footerHint}</span>
              ) : null
            }
            footerRight={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  props.onOpenModal(quest.slug);
                }}
              >
                {quest.actionLabel}
              </Button>
            }
          />
        ))}
      </div>
    </section>
  );
};
