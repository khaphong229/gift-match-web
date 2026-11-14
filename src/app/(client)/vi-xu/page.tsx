import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { FeatureIcon } from '@/components/icons';
import { Button, CoinBadge } from '@/components/ui';
import { UserLayout } from '@/components/user';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('WalletPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function WalletPage() {
  const t = await getTranslations('WalletPage');

  return (
    <UserLayout activeNav="coin">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-6 pb-20 sm:px-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
            {t('title')}
          </h1>
          <p className="mt-1 text-sm font-medium text-[#5B6170] sm:text-base">{t('subtitle')}</p>
        </div>

        {/* Coin Balance Card */}
        <div className="flex flex-col justify-between gap-6 rounded-[28px] border border-[#F2B544]/50 bg-gradient-to-br from-[#FBF0D9] via-[#FCEECC] to-[#F5D899] p-6 shadow-[0_8px_30px_rgba(242,181,68,0.18)] sm:flex-row sm:items-center sm:p-8">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#1C1F26]/70 uppercase">
              {t('balance_label')}
            </span>
            <div className="mt-2 flex items-center gap-3">
              <CoinBadge
                amount={1250}
                size="lg"
                className="border-[#1C1F26]/10 text-2xl font-black shadow-none"
              />
            </div>
            <p className="mt-2 text-xs font-medium text-[#1C1F26]/70">
              Tương đương 125.000 đ giá trị quy đổi voucher ưu đãi từ các đối tác.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" size="md">
              Đổi voucher quà
            </Button>
            <Button variant="outline" size="md">
              Lịch sử nhận xu
            </Button>
          </div>
        </div>

        {/* Quests and Rewards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Daily Check-in */}
          <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E2F1EE]">
                <FeatureIcon name="streak" size={32} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#1C1F26]">{t('daily_checkin')}</h3>
                <p className="mt-0.5 text-sm font-medium text-[#5B6170]">
                  {t('daily_checkin_desc')}
                </p>
              </div>
            </div>
            <Button variant="secondary" size="md" fullWidth>
              {t('checkin_action')}
            </Button>
          </div>

          {/* Lucky Spin Card */}
          <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ECEEFB]">
                <FeatureIcon name="lucky-spin" size={32} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#1C1F26]">{t('lucky_spin_title')}</h3>
                <p className="mt-0.5 text-sm font-medium text-[#5B6170]">{t('lucky_spin_desc')}</p>
              </div>
            </div>
            <Button variant="accent" size="md" fullWidth>
              {t('spin_action')}
            </Button>
          </div>

          {/* Watch Video for Coins Card */}
          <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FBF0D9]">
                <FeatureIcon name="video" size={32} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#1C1F26]">{t('watch_video_title')}</h3>
                <p className="mt-0.5 text-sm font-medium text-[#5B6170]">{t('watch_video_desc')}</p>
              </div>
            </div>
            <Button variant="secondary" size="md" fullWidth>
              {t('watch_video_action')}
            </Button>
          </div>

          {/* Invite Friends for Coins Card */}
          <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F4EC]">
                <FeatureIcon name="people" size={32} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#1C1F26]">
                  {t('invite_friend_title')}
                </h3>
                <p className="mt-0.5 text-sm font-medium text-[#5B6170]">
                  {t('invite_friend_desc')}
                </p>
              </div>
            </div>
            <Button variant="primary" size="md" fullWidth>
              {t('invite_friend_action')}
            </Button>
          </div>
        </div>
      </div>
    </UserLayout>
  );
}
