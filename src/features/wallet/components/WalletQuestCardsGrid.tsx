'use client';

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
  const secondaryQuests: SecondaryQuestItem[] = [
    {
      slug: 'lucky-spin',
      icon: 'lucky-spin',
      iconBgClass: 'bg-[#FDF3D8]',
      title: 'Vòng quay may mắn GiGi',
      description: 'Thử vận may mỗi ngày để săn xu thưởng và mã giảm giá đối tác độc quyền.',
      badgeText: `Còn ${props.todaySpinsLeft} lượt hôm nay`,
      badgeVariant: props.todaySpinsLeft > 0 ? 'success' : 'primary',
      actionLabel: 'Mở vòng quay',
      buttonVariant: 'accent',
    },
    {
      slug: 'swipe',
      icon: 'swipe',
      iconBgClass: 'bg-[#FDE8E1]',
      title: 'Lướt quà nhận xu',
      description: 'Khám phá gợi ý quà tặng hợp gu và nhận xu thưởng cho mỗi lượt tương tác.',
      badgeText: 'Nhiệm vụ tương tác',
      badgeVariant: 'discount',
      actionLabel: 'Bắt đầu lướt quà',
      buttonVariant: 'secondary',
    },
    {
      slug: 'video',
      icon: 'video',
      iconBgClass: 'bg-[#FDF3D8]',
      title: 'Xem video nhận xu',
      description: 'Xem trọn vẹn clip ngắn từ thương hiệu đối tác để cộng thêm Gift Coin vào ví.',
      badgeText: 'Tối đa 5 lượt/ngày',
      badgeVariant: 'warning',
      actionLabel: 'Xem video ngay',
      buttonVariant: 'secondary',
    },
    {
      slug: 'referral',
      icon: 'people',
      iconBgClass: 'bg-[#ECFDF5]',
      title: 'Mời bạn bè nhận xu',
      description:
        'Chia sẻ mã giới thiệu của bạn để cả hai cùng nhận thưởng Gift Coin khi đăng ký.',
      badgeText: 'Thưởng đôi +50 Xu',
      badgeVariant: 'success',
      actionLabel: 'Lấy mã giới thiệu',
      buttonVariant: 'primary',
    },
  ];

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#23272D] sm:text-2xl">
          Nhiệm vụ nhận xu mỗi ngày
        </h2>
        <p className="mt-1 text-sm font-medium text-[#7D828A] sm:text-base">
          Hoàn thành các hoạt động tương tác cùng GiGi để tích lũy thêm Gift Coin.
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
