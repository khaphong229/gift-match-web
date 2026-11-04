import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CoinIcon, GiftIcon, SparkleIcon, UsersIcon } from '@/components/icons';
import { Badge } from '@/components/ui';

type AdminDashboardPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: AdminDashboardPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'AdminDashboardPage',
  });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function AdminDashboardPage(props: AdminDashboardPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  const t = await getTranslations({
    locale,
    namespace: 'AdminDashboardPage',
  });

  const kpis = [
    {
      label: t('stat_total_matches'),
      value: '12,450',
      change: '+14% tuần này',
      isPositive: true,
      icon: SparkleIcon,
      color: 'bg-[#E2F1EE] text-[#0E7C6B]',
    },
    {
      label: t('stat_active_users'),
      value: '3,280',
      change: '+8% tháng này',
      isPositive: true,
      icon: UsersIcon,
      color: 'bg-[#ECEEFB] text-[#3B44B0]',
    },
    {
      label: t('stat_affiliate_clicks'),
      value: '8,920',
      change: '+22% tuần này',
      isPositive: true,
      icon: GiftIcon,
      color: 'bg-[#FBF0D9] text-[#E0A334]',
    },
    {
      label: t('stat_estimated_revenue'),
      value: '15,680,000 đ',
      change: '+18% so với kỳ trước',
      isPositive: true,
      icon: CoinIcon,
      color: 'bg-[#E8F4EC] text-[#2E6B45]',
    },
  ];

  const topGifts = [
    {
      id: 'g-1',
      title: 'Hộp Quà Trà Hoa Thảo Mộc & Mật Ong Rừng',
      matches: 1240,
      clicks: 860,
      platform: 'Shopee',
      rate: '69.3%',
    },
    {
      id: 'g-2',
      title: 'Nến Thơm Tinh Dầu Mùi Gỗ Trầm & Lavender',
      matches: 980,
      clicks: 720,
      platform: 'TikTok Shop',
      rate: '73.4%',
    },
    {
      id: 'g-3',
      title: 'Set Bút Ký Kim Loại Khắc Tên Cao Cấp',
      matches: 850,
      clicks: 540,
      platform: 'Tiki',
      rate: '63.5%',
    },
    {
      id: 'g-4',
      title: 'Khung Ảnh Gỗ Sồi Tự Nhiên Kèm Bản In',
      matches: 620,
      clicks: 410,
      platform: 'Shopee',
      rate: '66.1%',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
          {t('title')}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#5B6170] sm:text-base">{t('subtitle')}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-[#5B6170] uppercase">
                  {kpi.label}
                </span>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.color}`}
                >
                  <Icon size={20} strokeWidth={2.2} />
                </div>
              </div>

              <div>
                <div className="text-2xl font-black tracking-tight text-[#1C1F26] sm:text-3xl">
                  {kpi.value}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#2E6B45]">{kpi.change}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Products Table */}
      <div className="rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1C1F26]">{t('top_products_title')}</h2>
          <Badge variant="tag">Top tuần</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                <th className="px-2 py-3">Sản phẩm</th>
                <th className="px-2 py-3">Sàn TMĐT</th>
                <th className="px-2 py-3 text-right">Lượt gợi ý</th>
                <th className="px-2 py-3 text-right">Click mua</th>
                <th className="px-2 py-3 text-right">Tỷ lệ chuyển đổi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DED6]">
              {topGifts.map((gift) => (
                <tr key={gift.id} className="transition-colors hover:bg-[#F7F5F0]/60">
                  <td className="px-2 py-3.5 font-bold text-[#1C1F26]">{gift.title}</td>
                  <td className="px-2 py-3.5 font-semibold text-[#5B6170]">{gift.platform}</td>
                  <td className="px-2 py-3.5 text-right font-semibold text-[#1C1F26]">
                    {gift.matches.toLocaleString()}
                  </td>
                  <td className="px-2 py-3.5 text-right font-semibold text-[#0E7C6B]">
                    {gift.clicks.toLocaleString()}
                  </td>
                  <td className="px-2 py-3.5 text-right font-bold text-[#1C1F26]">{gift.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
