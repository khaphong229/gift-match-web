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
        let circleClass = 'border border-gm-outline bg-gm-surface text-gm-ink-muted';
        if (isCompleted) {
          circleClass = 'border border-gm-primary/30 bg-gm-primary-soft text-gm-primary-ink';
        } else if (isCurrent) {
          circleClass = 'border border-gm-primary bg-gm-primary text-white shadow-gm-card-sm';
        }
        let textClass = 'text-gm-ink-muted';
        if (isCurrent) {
          textClass = 'text-gm-primary-ink';
        } else if (isCompleted) {
          textClass = 'text-gm-ink';
        }

        return (
          <div key={step.number} className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-all duration-300 ${circleClass}`}
              >
                {isCompleted ? <CheckIcon size={14} strokeWidth={2.6} /> : step.number}
              </span>
              <span className={`text-xs font-bold transition-colors sm:text-sm ${textClass}`}>
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div className="h-[2px] w-5 overflow-hidden rounded-full bg-gm-surface-muted sm:w-8">
                <div
                  className={`h-full transition-all duration-500 ${
                    props.currentStep > step.number ? 'w-full bg-gm-primary' : 'w-0'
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
