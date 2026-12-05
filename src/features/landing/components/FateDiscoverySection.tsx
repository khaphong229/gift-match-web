'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';

const ZODIAC_SIGNS = [
  'Bạch Dương',
  'Kim Ngưu',
  'Song Tử',
  'Cự Giải',
  'Sư Tử',
  'Xử Nữ',
  'Thiên Bình',
  'Bọ Cạp',
  'Nhân Mã',
  'Ma Kết',
  'Bảo Bình',
  'Song Ngư',
];

// Astrological Destiny Discovery section.
// Deep navy starfield atmosphere with weekly horoscope meters and gift recommendations.
export const FateDiscoverySection = (props: { className?: string }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'love' | 'career' | 'finance' | 'health'>(
    'overview',
  );
  const [selectedZodiac, setSelectedZodiac] = useState('Ma Kết');

  return (
    <div id="fate" className={`relative bg-[#FCF9F2] text-[#23272D] ${props.className ?? ''}`}>
      {/* Main section */}
      <section className="relative mx-auto max-w-[1440px] overflow-hidden px-6 py-16 sm:px-12 lg:px-20 lg:py-20">
        <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Copy & Actions */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <span className="text-xs font-bold tracking-[0.12em] text-[#EF6B5B] uppercase sm:text-sm">
              KHÁM PHÁ VẬN MỆNH
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl lg:text-[52px] lg:leading-[54px]">
              Hiểu người nhận qua các vì sao.
            </h2>
            <p className="text-sm leading-relaxed font-medium text-[#7D828A] sm:text-base">
              Cung hoàng đạo tuần tới, thần số học, Tarot mỗi ngày — GiGi dùng để chọn đúng món quà,
              đúng thời điểm.
            </p>

            {/* Bullet list */}
            <div className="mt-1 flex flex-col gap-2.5">
              <div className="flex items-center gap-3 text-sm font-semibold text-[#23272D] sm:text-[15px]">
                <span className="h-2 w-2 rounded-full bg-[#EF6B5B]" />
                <span>Vận trình tuần của cả 12 cung</span>
              </div>
              <div className="flex items-center gap-3 text-sm font-semibold text-[#23272D] sm:text-[15px]">
                <span className="h-2 w-2 rounded-full bg-[#EF6B5B]" />
                <span>Thần số học cho bạn & người thân</span>
              </div>
              <div className="flex items-center gap-3 text-sm font-semibold text-[#23272D] sm:text-[15px]">
                <span className="h-2 w-2 rounded-full bg-[#EF6B5B]" />
                <span>Rút 1 lá Tarot miễn phí mỗi ngày</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-3 flex flex-wrap gap-3">
              <Link
                href="/dang-ky"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#EF6B5B] px-6 text-sm font-bold text-white no-underline transition-colors hover:bg-[#D95D4C]"
              >
                <span>Xem 12 cung tuần tới</span>
                <ArrowRightIcon size={16} />
              </Link>
              <Link
                href="/dang-ky"
                className="inline-flex h-12 items-center rounded-full border border-[#ECE6DA] bg-[#FDE8E1] px-6 text-sm font-bold text-[#D95D4C] no-underline transition-colors hover:bg-[#FAD6CB]"
              >
                <span>Thần số học</span>
              </Link>
            </div>
          </div>

          {/* Right: Zodiac Card */}
          <div className="lg:col-span-7">
            <div className="flex flex-col gap-4 rounded-[32px] border border-[#ECE6DA] bg-white p-6 shadow-[0_14px_34px_rgba(35,39,45,0.06)] sm:p-7">
              {/* Header */}
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FDF3D8] sm:h-16 sm:w-16">
                  <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
                    <line
                      x1="8"
                      y1="19"
                      x2="12"
                      y2="20"
                      stroke="#23272D"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <line
                      x1="12"
                      y1="20"
                      x2="23"
                      y2="16"
                      stroke="#23272D"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <line
                      x1="23"
                      y1="16"
                      x2="29"
                      y2="19"
                      stroke="#23272D"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <line
                      x1="29"
                      y1="19"
                      x2="29"
                      y2="24"
                      stroke="#23272D"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <circle cx="8" cy="19" r="3.6" fill="#23272D" />
                    <circle cx="12" cy="20" r="2.6" fill="#23272D" />
                    <circle cx="23" cy="16" r="3.6" fill="#23272D" />
                    <circle cx="29" cy="19" r="2.6" fill="#23272D" />
                    <circle cx="29" cy="24" r="3.6" fill="#23272D" />
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="text-xl font-bold text-[#23272D] sm:text-2xl">
                    {selectedZodiac}
                  </div>
                  <div className="text-xs font-semibold text-[#7D828A] sm:text-sm">
                    22/12 – 19/1 · Tuần 5 – 11/10
                  </div>
                </div>
                <span className="rounded-full bg-[#FDE8E1] px-3 py-1.5 text-xs font-bold text-[#D95D4C]">
                  Hà · bạn thân
                </span>
              </div>

              {/* Sub-tabs */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('overview');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'overview'
                      ? 'bg-[#EF6B5B] text-white'
                      : 'bg-[#F3EFE6] text-[#23272D] hover:bg-[#FDE8E1]'
                  }`}
                >
                  Tổng quan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('love');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'love'
                      ? 'bg-[#EF6B5B] text-white'
                      : 'bg-[#F3EFE6] text-[#23272D] hover:bg-[#FDE8E1]'
                  }`}
                >
                  Tình cảm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('career');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'career'
                      ? 'bg-[#EF6B5B] text-white'
                      : 'bg-[#F3EFE6] text-[#23272D] hover:bg-[#FDE8E1]'
                  }`}
                >
                  Sự nghiệp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('finance');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'finance'
                      ? 'bg-[#EF6B5B] text-white'
                      : 'bg-[#F3EFE6] text-[#23272D] hover:bg-[#FDE8E1]'
                  }`}
                >
                  Tài chính
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('health');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'health'
                      ? 'bg-[#EF6B5B] text-white'
                      : 'bg-[#F3EFE6] text-[#23272D] hover:bg-[#FDE8E1]'
                  }`}
                >
                  Sức khỏe
                </button>
              </div>

              {/* Weekly Highlight Quote */}
              <div className="text-lg leading-snug font-bold text-[#23272D] sm:text-[22px]">
                Tăng tốc sự nghiệp — nhớ chậm lại để yêu thương.
              </div>
              <p className="text-xs leading-relaxed text-[#7D828A] sm:text-sm">
                Nửa đầu tuần dành cho công việc, nửa sau hợp để kết nối. Một lời hỏi han bất ngờ sẽ
                được Ma Kết nhớ rất lâu.
              </p>

              {/* 4 Score Progress Indicators */}
              <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                <div className="rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-2.5">
                  <div className="text-xs font-bold text-[#7D828A]">Tình cảm</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div className="h-full w-[60%] bg-[#EF6B5B]" />
                    </div>
                    <b className="text-sm font-bold text-[#23272D]">3</b>
                  </div>
                </div>

                <div className="rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-2.5">
                  <div className="text-xs font-bold text-[#7D828A]">Sự nghiệp</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div className="h-full w-[100%] bg-[#EF6B5B]" />
                    </div>
                    <b className="text-sm font-bold text-[#23272D]">5</b>
                  </div>
                </div>

                <div className="rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-2.5">
                  <div className="text-xs font-bold text-[#7D828A]">Tài chính</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div className="h-full w-[80%] bg-[#EF6B5B]" />
                    </div>
                    <b className="text-sm font-bold text-[#23272D]">4</b>
                  </div>
                </div>

                <div className="rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-2.5">
                  <div className="text-xs font-bold text-[#7D828A]">Sức khỏe</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div className="h-full w-[60%] bg-[#EF6B5B]" />
                    </div>
                    <b className="text-sm font-bold text-[#23272D]">3</b>
                  </div>
                </div>
              </div>

              {/* GiGi Suggestion Callout */}
              <div className="flex items-start gap-3 rounded-[18px] bg-[#FDF3D8] p-3 text-[#23272D] sm:p-3.5">
                <span className="shrink-0 text-xs font-extrabold tracking-wider text-[#7A5300] uppercase">
                  NƠ GỢI Ý
                </span>
                <span className="text-xs leading-relaxed font-semibold sm:text-sm">
                  Tặng Hà món thư giãn mà thực tế (trà thảo mộc, nến gỗ tuyết tùng) vào Thứ Sáu 9/10
                  — ngày đẹp nhất tuần.
                </span>
              </div>

              {/* Link */}
              <Link
                href="/dang-ky"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D95D4C] hover:underline sm:text-sm"
              >
                <span>Đọc đầy đủ: từng khía cạnh, nhịp từng ngày, nên & tránh</span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom 12 Zodiac Pills */}
        <div className="relative z-10 mt-10 flex flex-wrap justify-between gap-1.5 sm:gap-2">
          {ZODIAC_SIGNS.map((sign) => {
            const isSelected = selectedZodiac === sign;
            return (
              <button
                key={sign}
                type="button"
                onClick={() => {
                  setSelectedZodiac(sign);
                }}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all sm:text-[13px] ${
                  isSelected
                    ? 'bg-[#EF6B5B] text-white shadow-sm'
                    : 'border border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#F3EFE6]'
                }`}
              >
                {sign}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
