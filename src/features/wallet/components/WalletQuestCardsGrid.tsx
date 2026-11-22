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
      iconBgClass: 'bg-[#ECEEFB]',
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
      iconBgClass: 'bg-[#FCE8E2]',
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
      iconBgClass: 'bg-[#FBF0D9]',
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
      iconBgClass: 'bg-[#E8F4EC]',
      title: t('quest_referral_title'),
      description: t('quest_referral_desc'),
      badgeText: t('quest_referral_badge'),
      badgeVariant: 'success',
      actionLabel: t('quest_referral_action'),
      buttonVariant: 'primary',
    },
  ];

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-extrabold text-[#1C1F26] sm:text-xl">
          {t('quests_section_title')}
        </h2>
        <p className="mt-0.5 text-xs font-medium text-[#5B6170] sm:text-sm">
          {t('quests_section_subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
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
          className="sm:col-span-2"
        />

        {secondaryQuests.map((quest) => (
          <div
            key={quest.slug}
            className="flex flex-col justify-between gap-5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${quest.iconBgClass}`}
              >
                <FeatureIcon name={quest.icon} size={32} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-[#1C1F26] sm:text-lg">
                    {quest.title}
                  </h3>
                  <Badge variant={quest.badgeVariant}>{quest.badgeText}</Badge>
                </div>

                <p className="mt-1 text-sm font-medium text-[#5B6170]">{quest.description}</p>
              </div>
            </div>

            <Button
              variant={quest.buttonVariant}
              size="md"
              fullWidth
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
