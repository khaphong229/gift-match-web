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
        let circleClass = 'border border-[#E7E3DA] bg-white text-[#8C92A0]';
        if (isCompleted) {
          circleClass = 'bg-[#E2F1EE] text-[#0E7C6B] ring-2 ring-[#0E7C6B]/30';
        } else if (isCurrent) {
          circleClass =
            'bg-gradient-to-br from-[#0E7C6B] to-[#129A85] text-white shadow-md ring-4 ring-[#E2F1EE]';
        }
        let textClass = 'text-[#8C92A0]';
        if (isCurrent) {
          textClass = 'text-[#0E7C6B]';
        } else if (isCompleted) {
          textClass = 'text-[#1C1F26]';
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
              <div className="h-[2px] w-5 overflow-hidden rounded-full bg-[#E7E3DA] sm:w-8">
                <div
                  className={`h-full transition-all duration-500 ${
                    props.currentStep > step.number
                      ? 'w-full bg-gradient-to-r from-[#0E7C6B] to-[#129A85]'
                      : 'w-0'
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
