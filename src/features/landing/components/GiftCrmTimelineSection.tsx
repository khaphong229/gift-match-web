/**
 * Section 4 — Gift CRM & Nhắc lịch tự động Âm/Dương (Figma 121:3111).
 */

import Link from 'next/link';
import { ArrowRightIcon, CheckIcon, GigiMascot } from '@/components/icons';
import { ScrollReveal } from './ScrollReveal';

type ReminderPreviewItem = {
  id: string;
  day: string;
  monthLabel: string;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeTone: 'primary' | 'neutral' | 'success';
};

const CRM_BENEFITS: readonly string[] = [
  'Hỗ trợ cả ngày Dương lịch và Âm lịch (Tết, sinh nhật, ngày kỷ niệm)',
  'Lưu sở thích, điều cần tránh và lịch sử quà để không tặng trùng',
  'Nhắc trước 7, 3 và 1 ngày kèm sẵn 3–5 món quà gợi ý qua Email & Web Push',
];

const UPCOMING_REMINDERS: readonly ReminderPreviewItem[] = [
  {
    id: 'mom-birthday',
    day: '18',
    monthLabel: 'TH12',
    title: 'Sinh nhật Mẹ (Dương lịch)',
    subtitle: 'Nhắc trước 7 ngày · Sẵn 5 gợi ý trà & sức khỏe',
    badgeText: 'Còn 12 ngày',
    badgeTone: 'primary',
  },
  {
    id: 'christmas-partner',
    day: '24',
    monthLabel: 'TH12',
    title: 'Giáng sinh cùng Người yêu',
    subtitle: 'Ngân sách 300k–500k · Nến thơm & Trang sức',
    badgeText: 'Còn 18 ngày',
    badgeTone: 'neutral',
  },
  {
    id: 'lunar-new-year',
    day: '01',
    monthLabel: 'TH01 ÂL',
    title: 'Tết Nguyên Đán (Âm lịch)',
    subtitle: 'Hộp quà Tết Bố Mẹ & Đối tác',
    badgeText: 'Âm lịch',
    badgeTone: 'success',
  },
];

const getBadgeClassName = (tone: ReminderPreviewItem['badgeTone']): string => {
  if (tone === 'success') {
    return 'border border-gm-border-success bg-gm-success-soft text-gm-success';
  }
  if (tone === 'neutral') {
    return 'bg-gm-surface-muted text-gm-ink-muted';
  }
  return 'bg-gm-primary-soft text-gm-primary-ink';
};

/**
 * Hiển thị section Gift CRM và bản xem trước lịch nhắc Âm/Dương tự động với card mở rộng 6:6.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho section.
 * @returns Section 2 cột cân đối giới thiệu hồ sơ người nhận và thẻ lịch nhắc sắp tới.
 */
export const GiftCrmTimelineSection = (props: { className?: string }) => (
  <section
    id="lich-nhac"
    className={`scroll-mt-20 px-6 py-14 sm:px-12 lg:px-16 ${props.className ?? ''}`}
  >
    <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Cột trái: Mô tả & danh sách lợi ích */}
      <ScrollReveal variant="left" className="lg:col-span-6">
        <div className="flex flex-col items-start gap-4">
          <span className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
            Gift CRM &amp; Nhắc lịch tự động
          </span>
          <h2 className="text-2xl leading-tight font-bold text-balance text-gm-ink sm:text-[30px] sm:leading-[38px]">
            Không bao giờ quên ngày quan trọng của người thương
          </h2>
          <p className="max-w-[52ch] text-sm/6 text-pretty text-gm-ink-secondary">
            Lưu hồ sơ từng người thân kèm sở thích, kích cỡ và lịch sử quà đã tặng để GiGi nhắc
            trước đúng lúc.
          </p>

          <ul className="flex flex-col gap-3 pt-1">
            {CRM_BENEFITS.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-2.5 text-sm/6 font-medium text-gm-ink"
              >
                <CheckIcon size={16} className="mt-1 shrink-0 text-gm-primary-ink" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <Link
            href="/dang-ky"
            className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gm-primary px-6 text-sm font-bold text-white no-underline transition-colors hover:bg-gm-primary-hover"
          >
            <span>Tạo hồ sơ người nhận đầu tiên</span>
            <ArrowRightIcon size={16} />
          </Link>
        </div>
      </ScrollReveal>

      {/* Cột phải: Thẻ xem trước Lịch nhắc mở rộng 6 cột với mascot GiGi lắc chuông 58px */}
      <ScrollReveal variant="right" delayMs={100} className="lg:col-span-6">
        <div className="rounded-[28px] border border-gm-outline bg-gm-surface-muted p-6 shadow-[0_14px_36px_rgba(35,39,45,0.06)] sm:p-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <GigiMascot
                variant="reminder"
                size={58}
                alt="GiGi lắc chuông nhắc lịch"
                className="h-14 w-14 shrink-0 sm:h-[58px] sm:w-[58px]"
              />
              <div className="min-w-0">
                <h3 className="text-base leading-snug font-bold text-gm-ink sm:text-[17px]">
                  Lịch nhắc sắp tới của bạn
                </h3>
                <p className="text-xs font-medium text-gm-ink-secondary">
                  Tự động đồng bộ Dương lịch &amp; Âm lịch
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-gm-primary-soft px-3 py-1 text-xs font-bold text-gm-primary-ink">
              Tự động nhắc
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {UPCOMING_REMINDERS.map((event) => (
              <div
                key={event.id}
                className="flex items-center gap-4 rounded-2xl border border-gm-outline bg-white px-4 py-3.5 sm:px-5 sm:py-4"
              >
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-gm-primary/25 bg-gm-primary-soft text-gm-primary-ink">
                  <span className="text-lg leading-none font-bold tabular-nums">{event.day}</span>
                  <span className="mt-1 text-[10px] leading-none font-bold tracking-wide uppercase">
                    {event.monthLabel}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-snug font-bold text-gm-ink">{event.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-pretty text-gm-ink-secondary">
                    {event.subtitle}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${getBadgeClassName(event.badgeTone)}`}
                >
                  {event.badgeText}
                </span>
              </div>
            ))}
          </div>
        </div>
      </ScrollReveal>
    </div>
  </section>
);
