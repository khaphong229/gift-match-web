'use client';

import { Card, StatCard } from '@/components/ui';
import type { AdminMatchingStats } from '../types';

type AdminMatchingKpisProps = {
  stats: AdminMatchingStats | null;
  isLoading?: boolean;
};

const formatCompactBudget = (amount: number): string => {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/u, '')}tr`;
  }
  return `${Math.round(amount / 1000)}K`;
};

export const AdminMatchingKpis = ({ stats, isLoading }: AdminMatchingKpisProps) => {
  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <Card key={idx} padding="md" className="h-[112px] animate-pulse">
            <div className="h-3 w-28 rounded bg-gm-surface-muted" />
            <div className="mt-4 h-7 w-20 rounded bg-gm-surface-muted" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Tổng số phiên gợi ý"
        value={stats.totalSessions.toLocaleString('vi-VN')}
        delta={`${stats.completedSessions.toLocaleString('vi-VN')} hoàn tất`}
        deltaTone="success"
      />
      <StatCard
        label="Tỷ lệ thành công"
        value={`${stats.successRatePercentage.toFixed(1).replace(/\.0$/u, '')}%`}
        delta={`${stats.pendingSessions} đang xử lý`}
        deltaTone="success"
      />
      <StatCard
        label="Phiên bồi hoàn / lỗi"
        value={stats.failedCompensatedSessions.toLocaleString('vi-VN')}
        delta="Hoàn xu Saga"
        deltaTone="neutral"
      />
      <StatCard
        label="Ngân sách trung bình"
        value={`${formatCompactBudget(stats.averageBudget.avgBudgetMin)}–${formatCompactBudget(stats.averageBudget.avgBudgetMax)}`}
        delta="Phổ ngân sách"
        deltaTone="brand"
      />
    </div>
  );
};
