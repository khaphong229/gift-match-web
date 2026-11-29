'use client';

import { useTranslations } from 'next-intl';
import type { FeatureIconName } from '@/components/icons';
import { FeatureIcon } from '@/components/icons';
import { Badge, Button } from '@/components/ui';
import type { CheckinRewardPolicyDto, WalletModalType } from '@/features/wallet/types/wallet.types';
import { DailyCheckinQuestCard } from './DailyCheckinQuestCard';

type SecondaryQuestItem = {
  slug: WalletModalType;
  icon: FeatureIconName;
  iconBgClass: string;
  title: string;
  description: string;
  badgeText: string;
  badgeVariant: 'primary' | 'discount' | 'warning' | 'success';
  actionLabel: string;
  buttonVariant: 'accent' | 'secondary' | 'primary';
};

/**
 * Renders the complete 5-card daily quest grid on `/vi-xu` (Daily Streak Check-in spanning full width
 * followed by Lucky Spin, Gift Swipe, Watch Video, and Friend Referral modal triggers).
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
  const t = useTranslations('Wallet');

  const secondaryQuests: SecondaryQuestItem[] = [
    {
      slug: 'lucky-spin',
      icon: 'lucky-spin',
      iconBgClass: 'bg-[#FDF3D8]',
      title: t('quest_spin_title'),
      description: t('quest_spin_desc'),
      badgeText: t('quest_spin_badge', { count: props.todaySpinsLeft }),
      badgeVariant: props.todaySpinsLeft > 0 ? 'success' : 'primary',
      actionLabel: t('quest_spin_action'),
      buttonVariant: 'accent',
    },
    {
      slug: 'swipe',
      icon: 'swipe',
      iconBgClass: 'bg-[#FDE8E1]',
      title: t('quest_swipe_title'),
      description: t('quest_swipe_desc'),
      badgeText: t('quest_swipe_badge'),
      badgeVariant: 'discount',
      actionLabel: t('quest_swipe_action'),
      buttonVariant: 'secondary',
    },
    {
      slug: 'video',
      icon: 'video',
      iconBgClass: 'bg-[#FDF3D8]',
      title: t('quest_video_title'),
      description: t('quest_video_desc'),
      badgeText: t('quest_video_badge'),
      badgeVariant: 'warning',
      actionLabel: t('quest_video_action'),
      buttonVariant: 'secondary',
    },
    {
      slug: 'referral',
      icon: 'people',
      iconBgClass: 'bg-[#ECFDF5]',
      title: t('quest_referral_title'),
      description: t('quest_referral_desc'),
      badgeText: t('quest_referral_badge'),
      badgeVariant: 'success',
      actionLabel: t('quest_referral_action'),
      buttonVariant: 'primary',
    },
  ];

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#23272D] sm:text-2xl">
          {t('quests_section_title')}
        </h2>
        <p className="mt-1 text-sm font-medium text-[#7D828A] sm:text-base">
          {t('quests_section_subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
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
          className="md:col-span-2 xl:col-span-4"
        />

        {secondaryQuests.map((quest) => (
          <div
            key={quest.slug}
            className="flex min-w-0 flex-col justify-between gap-6 rounded-[28px] border border-[#ECE6DA] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] transition-shadow hover:shadow-[0_12px_30px_rgba(28,31,38,0.09)] sm:p-7"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${quest.iconBgClass}`}
                >
                  <FeatureIcon name={quest.icon} size={38} />
                </div>
                <Badge variant={quest.badgeVariant} className="shrink-0">
                  {quest.badgeText}
                </Badge>
              </div>

              <div className="min-w-0">
                <h3 className="text-lg font-extrabold text-[#23272D] sm:text-xl">{quest.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#7D828A] sm:text-[15px]">
                  {quest.description}
                </p>
              </div>
            </div>

            <Button
              variant={quest.buttonVariant}
              size="md"
              fullWidth
              className="h-12 text-[15px]"
              onClick={() => {
                props.onOpenModal(quest.slug);
              }}
            >
              {quest.actionLabel}
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
};
