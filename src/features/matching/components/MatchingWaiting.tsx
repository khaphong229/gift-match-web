/**
 * Component MatchingWaiting: Màn hình "GiGi đang chọn quà (chờ)".
 *
 * Khớp 100% đặc tả giao diện và trải nghiệm từ V1-Gift-Waiting-3y9o.html:
 * - Linh vật GiGi thinking với thông điệp đang tính toán
 * - Tiến trình 6 bước matching (Đọc hồ sơ -> Tính cung mệnh -> Suy luận tính cách -> Lọc quà -> Chấm điểm -> So giá 3 sàn)
 * - Card kiến thức tâm lý người nhận quà
 * - Skeleton preview các sản phẩm sắp hiển thị
 * - Tự động đếm tiến độ chuyển sang màn Kết quả (Results)
 */

'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, EditIcon } from '@/components/icons';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { setActiveStep, setWaitingProgress } from '../slices/matchingSlice';
import type { AstrologyInsight, MatchingCriteria } from '../types';

const RELATIONSHIP_LABEL_MAP: Record<string, string> = {
  mother: 'Mẹ',
  father: 'Bố',
  parent: 'Bố mẹ',
  lover: 'Người yêu',
  friend: 'Bạn bè',
  colleague: 'Đồng nghiệp',
  boss: 'Sếp',
  partner: 'Đối tác',
  child: 'Bé yêu',
  relative: 'Người thân',
  other: 'Khác',
};

const WaitingStepsList = (props: {
  criteria: MatchingCriteria;
  astrology: AstrologyInsight | null;
  progress: number;
}) => {
  const { criteria, astrology, progress } = props;
  const relationship = RELATIONSHIP_LABEL_MAP[criteria.relationship] ?? 'Người thân';
  const interestsSummary =
    criteria.interests.length > 0
      ? criteria.interests.join(' · ')
      : 'Trọng tinh thần · thích trà · đồng hồ cơ';

  return (
    <div className="divide-y divide-[#ECE6DA] text-sm">
      {/* Bước 1: Đọc hồ sơ */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EF6B5B] text-white">
            <CheckIcon size={14} strokeWidth={2.4} />
          </span>
          <div>
            <div className="font-bold text-[#23272D]">Đọc hồ sơ {criteria.recipientName}</div>
            <div className="text-xs text-[#7D828A]">
              {relationship} · {criteria.jobTitle ?? 'Văn phòng'}
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-[#EF6B5B]">Xong</span>
      </div>

      {/* Bước 2: Cung, mệnh & thần số học */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EF6B5B] text-white">
            <CheckIcon size={14} strokeWidth={2.4} />
          </span>
          <div>
            <div className="font-bold text-[#23272D]">Tính cung, mệnh & thần số học</div>
            <div className="text-xs text-[#7D828A]">
              {astrology?.zodiac ?? 'Song Ngư'} · {astrology?.element ?? 'Thổ'} ·{' '}
              {astrology?.numerology ?? '11/2'}
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-[#EF6B5B]">Xong</span>
      </div>

      {/* Bước 3: Suy luận tính cách */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EF6B5B] text-white">
            <CheckIcon size={14} strokeWidth={2.4} />
          </span>
          <div>
            <div className="font-bold text-[#23272D]">Suy luận tính cách & sở thích</div>
            <div className="text-xs text-[#7D828A]">{interestsSummary}</div>
          </div>
        </div>
        <span className="text-xs font-bold text-[#EF6B5B]">Xong</span>
      </div>

      {/* Bước 4: Lọc theo ngân sách (thanh tiến trình) */}
      <div className="flex items-center justify-between py-3">
        <div className="flex-1 pr-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#EF6B5B] shadow-[0_0_0_4px_rgba(239,107,91,0.22)]">
              <span className="h-2 w-2 animate-ping rounded-full bg-white" />
            </span>
            <div>
              <div className="font-bold text-[#23272D]">
                Lọc quà theo ngân sách & điều nên tránh
              </div>
              <div className="text-xs text-[#7D828A]">
                12.480 sản phẩm → chọn lọc 48 món chuẩn nhất
              </div>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-2.5 ml-10 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-[#F3EFE6]">
            <div
              className="h-full bg-[#EF6B5B] transition-all duration-300"
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
        </div>
        <span className="text-xs font-bold text-[#7D828A]">{Math.min(100, progress)}%</span>
      </div>

      {/* Bước 5: Chấm điểm phù hợp */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
              progress >= 70
                ? 'border-[#EF6B5B] bg-[#EF6B5B] text-white'
                : 'border-[#ECE6DA] bg-white text-[#7D828A]'
            }`}
          >
            {progress >= 70 ? <CheckIcon size={14} strokeWidth={2.4} /> : '5'}
          </span>
          <div>
            <div className={`font-bold ${progress >= 70 ? 'text-[#23272D]' : 'text-[#7D828A]'}`}>
              Chấm điểm phù hợp /10
            </div>
            <div className="text-xs text-[#7D828A]">
              Sở thích · dịp · ngân sách · ý nghĩa · đánh giá thật
            </div>
          </div>
        </div>
        {progress >= 70 && <span className="text-xs font-bold text-[#EF6B5B]">Xong</span>}
      </div>

      {/* Bước 6: So giá 3 sàn */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
              progress >= 90
                ? 'border-[#EF6B5B] bg-[#EF6B5B] text-white'
                : 'border-[#ECE6DA] bg-white text-[#7D828A]'
            }`}
          >
            {progress >= 90 ? <CheckIcon size={14} strokeWidth={2.4} /> : '6'}
          </span>
          <div>
            <div className={`font-bold ${progress >= 90 ? 'text-[#23272D]' : 'text-[#7D828A]'}`}>
              So giá 3 sàn & kiểm tra tồn kho
            </div>
            <div className="text-xs text-[#7D828A]">Shopee · TikTok Shop · Lazada</div>
          </div>
        </div>
        {progress >= 90 && <span className="text-xs font-bold text-[#EF6B5B]">Xong</span>}
      </div>
    </div>
  );
};

const WaitingSidebar = (props: { astrology: AstrologyInsight | null }) => {
  const { astrology } = props;

  return (
    <aside className="flex flex-col gap-4 lg:col-span-5">
      {/* Card Đen/Navy: Mẹo tinh tế từ GiGi */}
      <div className="flex flex-col gap-2 rounded-[26px] bg-[#23272D] p-6 text-white shadow-md">
        <span className="text-[11px] font-bold tracking-widest text-[#F2B544] uppercase">
          TRONG LÚC CHỜ · BẠN CÓ BIẾT?
        </span>
        <h3 className="text-lg leading-snug font-bold">
          Người {astrology?.zodiac ?? 'Song Ngư'} thường nhớ cảm xúc lúc nhận quà hơn chính món quà.
        </h3>
        <p className="text-xs leading-relaxed text-[#F3EFE6]">
          GiGi gợi ý bạn trao quà trực tiếp kèm vài dòng viết tay — sẽ “ghi điểm” hơn rất nhiều so
          với việc gửi thẳng qua shipper.
        </p>
      </div>

      {/* Skeleton Preview 3 món quà sắp hiện */}
      <div className="flex flex-col gap-2.5">
        <div className="text-xs font-bold tracking-wider text-[#EF6B5B] uppercase">
          KẾT QUẢ SẮP HIỆN
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex animate-pulse flex-col gap-2 rounded-2xl border border-[#ECE6DA] bg-white p-2.5"
            >
              <div className="h-24 w-full rounded-xl bg-[#F3EFE6]" />
              <div className="h-3 w-4/5 rounded-md bg-[#F3EFE6]" />
              <div className="h-3 w-1/2 rounded-md bg-[#F3EFE6]" />
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-xs text-[#7D828A]">
        Quá 15 giây: GiGi hiện trước những món đã chấm xong. Mất mạng: GiGi lưu câu trả lời và tự
        tìm lại khi có mạng.
      </p>
    </aside>
  );
};

export const MatchingWaiting = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const astrology = useAppSelector((state) => state.matching.astrologyInsight);
  const [progress, setProgress] = useState(30);

  useEffect(() => {
    // Mô phỏng tiến trình 6 bước matching trong 3.5 giây
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + 15);
      });
    }, 450);

    return () => {
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    dispatch(setWaitingProgress(progress));
    if (progress >= 100) {
      dispatch(setActiveStep('results'));
    }
  }, [progress, dispatch]);

  const handleFinishWaiting = () => {
    dispatch(setWaitingProgress(100));
    dispatch(setActiveStep('results'));
  };

  const handleBackToWizard = () => {
    dispatch(setActiveStep('wizard'));
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      {/* Nút quay lại GiGi hỏi */}
      <div>
        <button
          type="button"
          onClick={handleBackToWizard}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-4 py-2 text-sm font-bold text-[#23272D] shadow-xs transition-colors hover:bg-[#FCF9F2]"
        >
          <ArrowLeftIcon size={16} strokeWidth={2.4} />
          <span>Quay lại · GiGi hỏi</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI: TIẾN TRÌNH MATCHING CHÍNH (7/12 cột) */}
        <section
          aria-label="Tiến trình GiGi chọn quà"
          className="flex flex-col gap-3 rounded-[30px] border border-[#ECE6DA] bg-white p-6 shadow-[0_10px_30px_rgba(28,31,38,0.07)] sm:p-8 lg:col-span-7"
        >
          {/* Header GiGi thinking */}
          <div className="flex items-center gap-4 border-b border-[#ECE6DA] pb-6 sm:gap-6">
            <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">
              <Image
                src="/assets/gigi-thinking.svg"
                alt="GiGi đang suy nghĩ"
                width={96}
                height={96}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <div>
              <div className="text-xs font-bold tracking-widest text-[#EF6B5B] uppercase">
                GIGI ĐANG CHỌN QUÀ CHO {criteria.recipientName.toUpperCase()}
              </div>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-[#23272D] sm:text-3xl">
                Chờ GiGi một chút nhé…
              </h1>
              <p className="mt-1 text-xs text-[#7D828A]">Thường chỉ mất 3–5 giây</p>
            </div>
          </div>

          {/* 6 Bước Matching chi tiết */}
          <WaitingStepsList criteria={criteria} astrology={astrology} progress={progress} />

          {/* Dải nút hành động */}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#ECE6DA] pt-4">
            <button
              type="button"
              onClick={handleBackToWizard}
              className="cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-4 py-2 text-xs font-bold text-[#23272D] hover:bg-[#FCF9F2]"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleBackToWizard}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-[#EF6B5B] hover:bg-[#FDE8E1]"
            >
              <EditIcon size={14} />
              <span>Sửa câu trả lời</span>
            </button>
            <div className="flex-1" />
            <button
              type="button"
              onClick={handleFinishWaiting}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#D95D4C]"
            >
              <span>Xem kết quả</span>
              <ArrowRightIcon size={14} strokeWidth={2.4} />
            </button>
          </div>
        </section>

        {/* CỘT PHẢI: KIẾN THỨC TẶNG QUÀ & SKELETON PREVIEW (5/12 cột) */}
        <WaitingSidebar astrology={astrology} />
      </div>
    </div>
  );
};
