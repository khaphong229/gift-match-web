'use client';

import { ArrowRightIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import { relationshipOptions } from '../../constants/wizardOptions';
import type { MatchingCriteria } from '../../types';

const CriteriaStatusItem = ({
  active,
  label,
  value,
}: {
  active: boolean;
  label: string;
  value: string | null;
}) => (
  <div className="flex flex-col gap-0.5 rounded-[12px] bg-gm-canvas px-3 py-2">
    <div
      className={`text-xs font-semibold ${active ? 'text-gm-primary-ink' : 'text-gm-ink-muted'}`}
    >
      {active ? `✓  ${label}` : `·  ${label}`}
    </div>
    <div className="text-sm font-medium text-gm-ink">
      {value ?? <span className="text-xs font-normal text-gm-ink-muted italic">Chưa chọn</span>}
    </div>
  </div>
);

type WizardSummarySidebarProps = {
  criteria: MatchingCriteria;
  understandingPercent: number;
  canShowResults: boolean;
  onTriggerRecommendations: () => void;
};

export const WizardSummarySidebar = ({
  criteria,
  understandingPercent,
  canShowResults,
  onTriggerRecommendations,
}: WizardSummarySidebarProps) => {
  const relationshipLabel =
    relationshipOptions.find((r) => r.value === criteria.relationship)?.label ??
    criteria.relationship;

  return (
    <aside className="sticky top-6 flex w-full shrink-0 flex-col gap-4 lg:w-[396px]">
      <Card padding="md" radius="lg" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gm-ink-muted">Độ thấu hiểu</span>
          <span className="text-sm font-bold text-gm-primary-ink tabular-nums">
            {understandingPercent}%
          </span>
        </div>
        <div className="h-[10px] w-full overflow-hidden rounded-full bg-gm-surface-muted">
          <div
            className="h-full rounded-full bg-gm-primary transition-all duration-500 ease-out"
            style={{ width: `${understandingPercent}%` }}
          />
        </div>
      </Card>

      <Card padding="md" radius="lg" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-gm-primary-soft text-xs font-bold text-gm-primary-ink">
              {criteria.recipientName ? criteria.recipientName.slice(0, 2).toUpperCase() : 'GM'}
            </div>
            <b className="text-[15px] font-bold text-gm-ink">Hồ sơ đang tìm quà</b>
          </div>
          {criteria.recipientId && <Badge variant="primary">Đã lưu</Badge>}
        </div>

        <div className="space-y-2.5">
          <CriteriaStatusItem
            active={Boolean(criteria.relationship)}
            label="Người nhận & Quan hệ"
            value={
              criteria.relationship
                ? `${criteria.recipientName || relationshipLabel} (${relationshipLabel})`
                : null
            }
          />
          <CriteriaStatusItem
            active={Boolean(criteria.occasion)}
            label="Dịp tặng"
            value={criteria.occasion || null}
          />
          <CriteriaStatusItem
            active={criteria.budgetMax > 0}
            label="Khoảng ngân sách"
            value={
              criteria.budgetMax > 0
                ? `${criteria.budgetMin.toLocaleString('vi-VN')}đ – ${criteria.budgetMax.toLocaleString('vi-VN')}đ`
                : null
            }
          />
          <CriteriaStatusItem
            active={criteria.interests.length > 0}
            label="Sở thích"
            value={criteria.interests.length > 0 ? criteria.interests.join(', ') : null}
          />
          <CriteriaStatusItem
            active={criteria.meanings.length > 0}
            label="Ý nghĩa thông điệp"
            value={criteria.meanings.length > 0 ? criteria.meanings.join(', ') : null}
          />
        </div>
      </Card>

      <Button
        variant="primary"
        size="lg"
        fullWidth
        disabled={!canShowResults}
        rightIcon={<ArrowRightIcon size={18} strokeWidth={2.5} />}
        onClick={onTriggerRecommendations}
      >
        Xem gợi ý ngay
      </Button>
    </aside>
  );
};
