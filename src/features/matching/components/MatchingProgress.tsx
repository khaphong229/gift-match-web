/**
 * Component MatchingProgress: Thanh tiến trình 4 bước gợi ý quà tặng cao cấp.
 *
 * (1) Người nhận -> (2) Dịp tặng -> (3) Ngân sách & Ý nghĩa -> (4) Gợi ý quà
 */

'use client';

import { CheckIcon } from '@/components/icons';

type MatchingProgressProps = {
  currentStep: 1 | 2 | 3 | 4;
  className?: string;
};

export const MatchingProgress = (props: MatchingProgressProps) => {
  const steps = [
    { number: 1, label: 'Người nhận' },
    { number: 2, label: 'Dịp tặng' },
    { number: 3, label: 'Ngân sách & Ý nghĩa' },
    { number: 4, label: 'Gợi ý quà' },
  ];

  return (
    <div
      aria-label="Tiến trình gợi ý quà"
      className={`flex items-center gap-2 overflow-x-auto py-2 text-sm select-none ${
        props.className ?? ''
      }`}
    >
      {steps.map((step, index) => {
        const isCompleted = props.currentStep > step.number;
        const isCurrent = props.currentStep === step.number;
        let circleClass = 'border border-[#ECE6DA] bg-white text-[#7D828A]';
        if (isCompleted) {
          circleClass = 'bg-[#FDE8E1] text-[#EF6B5B] ring-2 ring-[#EF6B5B]/30';
        } else if (isCurrent) {
          circleClass = 'bg-[#EF6B5B] text-white shadow-md ring-4 ring-[#FDE8E1]';
        }
        let textClass = 'text-[#7D828A]';
        if (isCurrent) {
          textClass = 'text-[#EF6B5B]';
        } else if (isCompleted) {
          textClass = 'text-[#23272D]';
        }

        return (
          <div key={step.number} className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-black transition-all duration-300 ${circleClass}`}
              >
                {isCompleted ? <CheckIcon size={14} strokeWidth={2.8} /> : step.number}
              </span>
              <span className={`text-xs font-extrabold transition-colors sm:text-sm ${textClass}`}>
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div className="h-[2px] w-5 overflow-hidden rounded-full bg-[#F3EFE6] sm:w-8">
                <div
                  className={`h-full transition-all duration-500 ${
                    props.currentStep > step.number ? 'w-full bg-[#EF6B5B]' : 'w-0'
                  }`}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
