import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CalendarIcon, SparkleIcon } from '@/components/icons';
import { Badge, Button } from '@/components/ui';
import { UserLayout } from '@/components/user';

type CalendarPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: CalendarPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'CalendarPage' });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function CalendarPage(props: CalendarPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'CalendarPage' });

  const mockOccasions = [
    {
      id: 'occ-1',
      recipientName: 'Mẹ yêu (Lê Thị Ngọc)',
      relationship: 'Mẹ',
      occasionName: 'Sinh nhật lần thứ 56',
      daysLeft: 5,
      dateFormatted: '12 Tháng 11 (12/10 Âm lịch)',
      budgetTarget: '500.000 đ – 1.000.000 đ',
      suggestedGift: 'Set Trà Thảo Mộc & Hộp Giữ Nhiệt Cao Cấp',
    },
    {
      id: 'occ-2',
      recipientName: 'Thu Hà',
      relationship: 'Người yêu',
      occasionName: 'Kỷ niệm 2 năm yêu nhau',
      daysLeft: 18,
      dateFormatted: '25 Tháng 11',
      budgetTarget: '1.000.000 đ – 2.000.000 đ',
      suggestedGift: 'Dây Chuyền Bạc Ý Đính Đá Tinh Xảo',
    },
    {
      id: 'occ-3',
      recipientName: 'Minh Quân',
      relationship: 'Bạn thân',
      occasionName: 'Tân gia nhà mới',
      daysLeft: 32,
      dateFormatted: '09 Tháng 12',
      budgetTarget: '500.000 đ – 800.000 đ',
      suggestedGift: 'Đèn Ngủ Gốm Sứ Tự Nhiên & Bộ Tinh Dầu Xông',
    },
  ];

  return (
    <UserLayout activeNav="calendar">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 pb-20 sm:px-6">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
              {t('title')}
            </h1>
            <p className="mt-1 max-w-2xl text-sm font-medium text-[#5B6170] sm:text-base">
              {t('subtitle')}
            </p>
          </div>
          <Button variant="primary" size="md">
            {t('add_event_button')}
          </Button>
        </div>

        {/* Occasions Timeline List */}
        <div className="space-y-4">
          {mockOccasions.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:p-6"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E2F1EE] text-[#0E7C6B]">
                  <CalendarIcon size={24} strokeWidth={2.2} />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-[#1C1F26] sm:text-lg">
                      {item.occasionName}
                    </span>
                    <Badge variant="time">Còn {item.daysLeft} ngày</Badge>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5B6170] sm:text-sm">
                    <span>
                      Dành cho: <strong className="text-[#1C1F26]">{item.recipientName}</strong>
                    </span>
                    <span>•</span>
                    <span>{item.dateFormatted}</span>
                  </div>

                  <div className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#E2F1EE] px-2.5 py-1 text-xs font-semibold text-[#0E7C6B]">
                    <SparkleIcon size={14} />
                    <span>Gợi ý GiGi: {item.suggestedGift}</span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 sm:text-right">
                <div className="mb-1 text-xs font-semibold text-[#5B6170]">Ngân sách dự tính</div>
                <div className="text-sm font-extrabold text-[#1C1F26] sm:text-base">
                  {item.budgetTarget}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </UserLayout>
  );
}
