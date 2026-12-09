/**
 * Section 6 — Final CTA Banner trên Landing Page (Figma 121:3283).
 */

import Link from 'next/link';
import { ArrowRightIcon, GigiMascot } from '@/components/icons';
import { ScrollReveal } from './ScrollReveal';

/**
 * Hiển thị khối kêu gọi hành động cuối Landing Page với mascot GiGi và 2 nút CTA.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho section.
 * @returns Banner Final CTA nền hồng ấm chuẩn Figma.
 */
export const FinalCtaSection = (props: { className?: string }) => (
  <section id="bat-dau" className={`px-6 pt-4 pb-14 sm:px-12 lg:px-16 ${props.className ?? ''}`}>
    <ScrollReveal variant="scale">
      <div className="mx-auto flex max-w-[1220px] flex-col items-start justify-between gap-6 rounded-[24px] border border-gm-primary/30 bg-gm-primary-soft px-7 py-8 sm:px-11 sm:py-9 lg:flex-row lg:items-center">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
          <GigiMascot
            variant="happy"
            size={84}
            alt="GiGi chào đón bạn"
            className="h-20 w-20 shrink-0 sm:h-[84px] sm:w-[84px]"
          />
          <div className="flex flex-col gap-1.5">
            <h2 className="text-xl leading-snug font-bold text-balance text-gm-ink sm:text-[22px]">
              Sẵn sàng tìm món quà khiến người nhận mỉm cười?
            </h2>
            <p className="text-sm/6 text-pretty text-gm-ink-secondary">
              Trải nghiệm miễn phí ngay trong 30 giây, mở khóa trọn bộ gợi ý quà và lịch nhắc dịp.
            </p>
          </div>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto lg:shrink-0">
          <Link
            href="/dang-nhap"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gm-primary px-7 text-sm font-bold whitespace-nowrap text-white no-underline transition-colors hover:bg-gm-primary-hover sm:w-auto sm:flex-1 lg:flex-initial"
          >
            <span>Thử GiGi AI ngay</span>
            <ArrowRightIcon size={16} />
          </Link>
          <Link
            href="/dang-ky"
            className="inline-flex h-12 w-full items-center justify-center rounded-full border border-gm-outline bg-white px-7 text-sm font-bold whitespace-nowrap text-gm-ink no-underline transition-colors hover:bg-gm-canvas sm:w-auto sm:flex-1 lg:flex-initial"
          >
            Đăng ký miễn phí
          </Link>
        </div>
      </div>
    </ScrollReveal>
  </section>
);
