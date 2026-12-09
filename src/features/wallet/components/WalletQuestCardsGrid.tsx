'use client';

import type { FeatureIconName } from '@/components/icons';
import { FeatureIcon } from '@/components/icons';
import type { QuestIconTone, QuestRewardTone } from '@/components/ui';
import { Button, QuestCard } from '@/components/ui';
import type { WalletModalType } from '@/features/wallet/types/wallet.types';

type BonusQuestItem = {
  slug: WalletModalType;
  icon: FeatureIconName;
  iconTone: QuestIconTone;
  title: string;
  description: string;
  rewardLabel: string;
  rewardTone: QuestRewardTone;
  footerHint?: string;
  actionLabel: string;
};

const BONUS_QUEST_ITEMS: readonly BonusQuestItem[] = [
  {
    slug: 'swipe',
    icon: 'swipe',
    iconTone: 'coral',
    title: 'Lướt quà nhận xu',
    description: 'Khám phá gợi ý quà tặng và tích lũy xu theo phiên xem.',
    rewardLabel: 'Nhiệm vụ tương tác',
    rewardTone: 'primary',
    actionLabel: 'Bắt đầu lướt quà',
  },
  {
    slug: 'video',
    icon: 'video',
    iconTone: 'sky',
    title: 'Xem video nhận xu',
    description: 'Xem video từ đối tác để nhận thêm xu thưởng.',
    rewardLabel: 'Tối đa 5 lượt/ngày',
    rewardTone: 'coin',
    footerHint: 'Cộng xu sau khi xem đủ giây',
    actionLabel: 'Xem video ngay',
  },
  {
    slug: 'referral',
    icon: 'referral',
    iconTone: 'mint',
    title: 'Mời bạn bè nhận xu',
    description: 'Mời bạn tham gia GiftMatch để cùng tích lũy xu thưởng.',
    rewardLabel: 'Thưởng đôi +50 Xu',
    rewardTone: 'success',
    actionLabel: 'Lấy mã giới thiệu',
  },
];

/**
 * Renders the 3-column bonus quest strip below the main 2-column hub on `/vi-xu`
 * for Gift Swipe, Watch Video, and Friend Referral using cohesive `primary`, `coin`, and `success` reward tones.
 *
 * @param props - Modal coordinator trigger callback.
 * @returns 3-column quest strip section.
 */
export const WalletQuestCardsGrid = (props: { onOpenModal: (slug: WalletModalType) => void }) => (
  <section className="flex flex-col gap-4">
    <h2 className="text-lg font-bold text-gm-ink sm:text-xl">Nhiệm vụ nhận thêm xu</h2>

    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {BONUS_QUEST_ITEMS.map((quest) => (
        <QuestCard
          key={quest.slug}
          iconTone={quest.iconTone}
          icon={<FeatureIcon name={quest.icon} size={32} />}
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
