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
import { Button, Card } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { setActiveStep, setWaitingProgress } from '../slices/matchingSlice';
import type { AstrologyInsight, MatchingCriteria } from '../types';
import { MatchingProgress } from './MatchingProgress';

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
      : 'Phổ biến theo dịp & thông điệp ý nghĩa';

  return (
    <div className="divide-y divide-gm-outline text-sm">
      {/* Bước 1: Đọc hồ sơ */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gm-primary text-white">
            <CheckIcon size={14} strokeWidth={2.4} />
          </span>
          <div>
            <div className="font-bold text-gm-ink">
              Tầng 1 · Đọc hồ sơ {criteria.recipientName || relationship}
            </div>
            <div className="text-xs text-gm-ink-muted">
              {relationship} · {criteria.jobTitle ?? 'Theo thông tin đã chọn'}
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-gm-primary-ink">Xong</span>
      </div>

      {/* Bước 2: Cung, mệnh & thần số học */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gm-primary text-white">
            <CheckIcon size={14} strokeWidth={2.4} />
          </span>
          <div>
            <div className="font-bold text-gm-ink">Phân tích ngữ cảnh & sắc thái</div>
            <div className="text-xs text-gm-ink-muted">
              {astrology?.zodiac ?? 'Tinh tế'} · {astrology?.element ?? 'Hài hòa'} ·{' '}
              {criteria.occasion || 'Theo dịp tặng'}
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-gm-primary-ink">Xong</span>
      </div>

      {/* Bước 3: Suy luận tính cách */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gm-primary text-white">
            <CheckIcon size={14} strokeWidth={2.4} />
          </span>
          <div>
            <div className="font-bold text-gm-ink">Khớp sở thích & hồ sơ người nhận</div>
            <div className="text-xs text-gm-ink-muted">{interestsSummary}</div>
          </div>
        </div>
        <span className="text-xs font-bold text-gm-primary-ink">Xong</span>
      </div>

      {/* Bước 4: Lọc theo ngân sách (thanh tiến trình) */}
      <div className="flex items-center justify-between py-3">
        <div className="flex-1 pr-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gm-primary">
              <span className="h-2 w-2 animate-ping rounded-full bg-white" />
            </span>
            <div>
              <div className="font-bold text-gm-ink">
                Tầng 2 · Lọc theo tuổi, dịp, quan hệ & ngân sách
              </div>
              <div className="text-xs text-gm-ink-muted">
                Sàng lọc danh mục phù hợp với tiêu chí bạn đã chọn
              </div>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-2.5 ml-10 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-gm-surface-muted">
            <div
              className="h-full bg-gm-primary transition-all duration-300"
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
        </div>
        <span className="text-xs font-bold text-gm-ink-muted tabular-nums">
          {Math.min(100, progress)}%
        </span>
      </div>

      {/* Bước 5: Chấm điểm phù hợp */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
              progress >= 70
                ? 'border-gm-primary bg-gm-primary text-white'
                : 'border-gm-outline bg-gm-surface text-gm-ink-muted'
            }`}
          >
            {progress >= 70 ? <CheckIcon size={14} strokeWidth={2.4} /> : '5'}
          </span>
          <div>
            <div className={`font-bold ${progress >= 70 ? 'text-gm-ink' : 'text-gm-ink-muted'}`}>
              Tầng 2 · Chấm điểm ngữ nghĩa & đa dạng danh mục
            </div>
            <div className="text-xs text-gm-ink-muted">
              Sở thích · kiêng kỵ · độ tuổi · ngữ nghĩa · đánh giá thật
            </div>
          </div>
        </div>
        {progress >= 70 && <span className="text-xs font-bold text-gm-primary-ink">Xong</span>}
      </div>

      {/* Bước 6: Tầng 3 AI Re-ranker */}
      <div className="flex items-center justify-between py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${
              progress >= 90
                ? 'border-gm-primary bg-gm-primary text-white'
                : 'border-gm-outline bg-gm-surface text-gm-ink-muted'
            }`}
          >
            {progress >= 90 ? <CheckIcon size={14} strokeWidth={2.4} /> : '6'}
          </span>
          <div>
            <div className={`font-bold ${progress >= 90 ? 'text-gm-ink' : 'text-gm-ink-muted'}`}>
              Tầng 3 · GiGi AI chọn Top 3 & viết lý do cá nhân hóa
            </div>
            <div className="text-xs text-gm-ink-muted">An toàn · Độc đáo · Cao cấp</div>
          </div>
        </div>
        {progress >= 90 && <span className="text-xs font-bold text-gm-primary-ink">Xong</span>}
      </div>
    </div>
  );
};

const WaitingSidebar = (props: { astrology: AstrologyInsight | null }) => {
  const { astrology } = props;

  return (
    <aside className="flex flex-col gap-4 lg:col-span-5">
      {/* Card Blush ấm đồng bộ hệ Design System */}
      <Card
        padding="md"
        radius="lg"
        className="flex flex-col gap-2 bg-gm-primary-soft/65 text-gm-ink"
      >
        <span className="text-[11px] font-bold tracking-wider text-gm-primary-ink uppercase">
          TRONG LÚC CHỜ · BẠN CÓ BIẾT?
        </span>
        <h3 className="text-lg leading-snug font-bold text-gm-ink">
          Người {astrology?.zodiac ?? 'được tặng'} thường nhớ cảm xúc lúc nhận quà hơn chính món
          quà.
        </h3>
        <p className="text-xs leading-relaxed text-gm-ink-secondary">
          GiGi gợi ý bạn trao quà trực tiếp kèm vài dòng viết tay — sẽ “ghi điểm” hơn rất nhiều so
          với việc gửi thẳng qua đơn vị vận chuyển.
        </p>
      </Card>

      {/* Skeleton Preview 3 món quà sắp hiện */}
      <div className="flex flex-col gap-2.5">
        <div className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
          KẾT QUẢ SẮP HIỆN
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex animate-pulse flex-col gap-2 rounded-gm-card border border-gm-outline bg-gm-surface p-2.5 shadow-gm-card-sm"
            >
              <div className="h-24 w-full rounded-gm-tile bg-gm-surface-muted" />
              <div className="h-3 w-4/5 rounded-md bg-gm-surface-muted" />
              <div className="h-3 w-1/2 rounded-md bg-gm-surface-muted" />
            </div>
          ))}
        </div>
      </div>

      <p className="text-center text-xs text-gm-ink-muted">
        Nếu kết quả chưa kịp tải đầy đủ sau 15 giây, GiGi vẫn giữ sẵn các lựa chọn phù hợp nhất để
        bạn xem trước.
      </p>
    </aside>
  );
};

export const MatchingWaiting = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const astrology = useAppSelector((state) => state.matching.astrologyInsight);
  const status = useAppSelector((state) => state.matching.status);
  const [progress, setProgress] = useState(30);

  useEffect(() => {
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
    if (progress >= 100 && status !== 'loading') {
      dispatch(setActiveStep('results'));
    }
  }, [progress, status, dispatch]);

  const handleFinishWaiting = () => {
    dispatch(setWaitingProgress(100));
    dispatch(setActiveStep('results'));
  };

  const handleBackToWizard = () => {
    dispatch(setActiveStep('wizard'));
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      {/* Nút quay lại GiGi hỏi & Tiến trình */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ArrowLeftIcon size={15} strokeWidth={2.4} />}
          onClick={handleBackToWizard}
          className="self-start"
        >
          Quay lại · GiGi hỏi
        </Button>
        <MatchingProgress currentStep={3} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI: TIẾN TRÌNH MATCHING CHÍNH (7/12 cột) */}
        <Card padding="lg" radius="lg" className="flex flex-col gap-3 lg:col-span-7">
          {/* Header GiGi thinking */}
          <div className="flex items-center gap-4 border-b border-gm-outline pb-6 sm:gap-6">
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
              <div className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
                GIGI ĐANG CHỌN QUÀ CHO {(criteria.recipientName || 'NGƯỜI NHẬN').toUpperCase()}
              </div>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-gm-ink sm:text-3xl">
                Chờ GiGi một chút nhé…
              </h1>
              <p className="mt-1 text-xs text-gm-ink-muted">Thường chỉ mất 3–5 giây</p>
            </div>
          </div>

          {/* 6 Bước Matching chi tiết */}
          <WaitingStepsList criteria={criteria} astrology={astrology} progress={progress} />

          {/* Dải nút hành động */}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-gm-outline pt-4">
            <Button variant="secondary" size="sm" onClick={handleBackToWizard}>
              Hủy
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<EditIcon size={14} />}
              onClick={handleBackToWizard}
            >
              Sửa câu trả lời
            </Button>
            <div className="flex-1" />
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRightIcon size={14} strokeWidth={2.4} />}
              onClick={handleFinishWaiting}
            >
              Xem kết quả
            </Button>
          </div>
        </Card>

        {/* CỘT PHẢI: KIẾN THỨC TẶNG QUÀ & SKELETON PREVIEW (5/12 cột) */}
        <WaitingSidebar astrology={astrology} />
      </div>
    </div>
  );
};
