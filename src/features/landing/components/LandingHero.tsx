'use client';

import { useState } from 'react';
import { CalendarIcon, GigiMascot, SparkleIcon } from '@/components/icons';
import { AskGigiAnimatedText } from './AskGigiAnimatedText';
import { HeroFloatingProductCard } from './HeroFloatingProductCard';
import type { HeroMadlibsSelection } from './HeroMadlibsBox';
import { HeroMadlibsBox } from './HeroMadlibsBox';
import { LandingHeader } from './LandingHeader';

const INITIAL_SELECTION: HeroMadlibsSelection = {
  recipient: 'Sếp',
  occasion: 'Sinh nhật',
  meaning: 'Biết ơn',
  budget: '300 – 500K',
};

/**
 * Hero mở đầu của Landing Page công khai (/) với tiêu đề động "Hỏi GiGi",
 * hộp Mad-libs tương tác, mascot GiGi vẫy tay chào và 3 thẻ nổi lắc lư nhẹ.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho section Hero.
 * @returns Section Hero vừa trọn màn hình đầu tiên trên desktop và mobile.
 */
export const LandingHero = (props: { className?: string }) => {
  const [selection, setSelection] = useState<HeroMadlibsSelection>(INITIAL_SELECTION);

  return (
    <section className={`relative z-20 bg-[#FCF9F2] text-[#23272D] ${props.className ?? ''}`}>
      {/* Background Decorative SVG Graphic (chỉ clip nền trang trí, không cắt dropdown Mad-libs) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <svg
          width="1440"
          height="760"
          viewBox="0 0 1440 760"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-80"
        >
          <circle cx="1180" cy="300" r="280" fill="#FDE8E1" opacity=".6" />
          <circle cx="1260" cy="140" r="64" fill="#FDF3D8" />
          <circle cx="900" cy="610" r="36" fill="#F3EFE6" />
          <path
            d="M-40 650 C 200 540 360 700 620 590"
            fill="none"
            stroke="#ECE6DA"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Top Navigation */}
      <LandingHeader />

      {/* Main Hero Container — dịch gọn lên trên để trọn màn hình laptop */}
      <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-6 pt-2 pb-12 lg:grid-cols-12 lg:gap-10 lg:px-16 lg:pt-4 lg:pb-14">
        {/* Left Column: Heading & Mad-libs */}
        <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-7">
          {/* Pill Badge */}
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FDE8E1] px-3.5 py-1.5 text-xs font-bold text-[#D95D4C] sm:text-[13px]">
            <SparkleIcon size={14} className="text-[#EF6B5B]" />
            <span>Gợi ý quà có ý nghĩa cho người Việt</span>
          </div>

          {/* Large Hero Headline với cụm "Hỏi GiGi" chuyển động A + C */}
          <h1 className="text-4xl font-extrabold tracking-tight text-[#23272D] sm:text-6xl sm:leading-[1.1] lg:text-[66px] lg:leading-[74px]">
            Tặng gì bây giờ?
            <br />
            <AskGigiAnimatedText />
            {' là có.'}
          </h1>

          {/* Subtitle */}
          <p className="max-w-[580px] text-base leading-relaxed font-medium text-[#7D828A] sm:text-[17px] sm:leading-7">
            GiGi hiểu người nhận, nhớ giùm mọi dịp, chọn quà đúng ngân sách và nói cho bạn biết món
            quà ấy muốn gửi gắm điều gì.
          </p>

          {/* Interactive Mad-libs Query Box */}
          <HeroMadlibsBox onSelectionChange={setSelection} />
        </div>

        {/* Right Column: GiGi Mascot with 3 Gentle Swaying Floating Cards */}
        <div className="relative flex justify-center lg:col-span-5">
          <div className="relative h-[438px] w-full max-w-[460px] sm:h-[488px]">
            {/* GiGi Mascot Animated Waving SVG */}
            <div className="group absolute inset-x-0 top-2 flex justify-center">
              <div className="transition-transform duration-300 group-hover:scale-105">
                <GigiMascot
                  variant="default"
                  size={296}
                  alt="GiGi – trợ lý tặng quà đang vẫy tay chào"
                  className="h-56 w-56 sm:h-[296px] sm:w-[296px]"
                />
              </div>
            </div>

            {/* Floating Card 1: Top Notification (Butter Yellow) — lắc lư nhẹ */}
            <div className="gm-hero-card-sway-1 absolute top-0 right-1 rounded-[18px_18px_18px_4px] border border-[#ECE6DA] bg-[#FDF3D8] px-4 py-2 text-sm font-bold text-[#23272D] shadow-[0_12px_30px_rgba(35,39,45,0.10)] sm:right-4 sm:text-[15px]">
              Còn 3 ngày: sinh nhật chị Lan!
            </div>

            {/* Floating Card 2: Live Real Product Match Card từ SVC-2 — lắc lư nhẹ */}
            <HeroFloatingProductCard selection={selection} />

            {/* Floating Card 3: Bottom Lunar/Solar Reminder Pill — lắc lư nhẹ */}
            <div className="gm-hero-card-sway-3 absolute right-0 bottom-0 flex items-center gap-2.5 rounded-[18px] border border-[#ECE6DA] bg-white px-4 py-2.5 text-[#23272D] shadow-[0_12px_30px_rgba(35,39,45,0.10)] sm:right-2">
              <CalendarIcon size={18} className="shrink-0 text-[#EF6B5B]" />
              <span className="text-xs font-bold sm:text-sm">
                Nhắc tự động cả lịch Âm &amp; Dương trước 7 ngày
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
