'use client';

import { CheckIcon, CoinIcon, GiftIcon, SparkleIcon } from '@/components/icons';
import type { AdminMatchingStats } from '../types';

type AdminMatchingKpisProps = {
  stats: AdminMatchingStats | null;
  isLoading?: boolean;
};

export const AdminMatchingKpis = ({ stats, isLoading }: AdminMatchingKpisProps) => {
  const cards = [
    {
      title: 'Tổng số phiên gợi ý',
      value: stats ? stats.totalSessions.toLocaleString('vi-VN') : '...',
      subText: `${stats?.pendingSessions ?? 0} đang chờ xử lý`,
      badge: 'matching_db',
      badgeColor: 'bg-[#FDE8E1] text-[#D95D4C] border-[#ECE6DA]',
      icon: SparkleIcon,
      iconBg: 'bg-[#FDE8E1] text-[#D95D4C]',
      accentBar: 'bg-[#EF6B5B]',
    },
    {
      title: 'Phiên hoàn tất thành công',
      value: stats ? stats.completedSessions.toLocaleString('vi-VN') : '...',
      subText: `${stats?.failedCompensatedSessions ?? 0} phiên bồi hoàn`,
      badge: 'Saga Completed',
      badgeColor: 'bg-[#ECFDF5] text-[#15803D] border-[#ECE6DA]',
      icon: CheckIcon,
      iconBg: 'bg-[#ECFDF5] text-[#15803D]',
      accentBar: 'bg-[#15803D]',
    },
    {
      title: 'Tỉ lệ gợi ý thành công',
      value: stats ? `${stats.successRatePercentage}%` : '...',
      subText: 'Chuẩn SLA hệ thống >= 90%',
      badge: stats && stats.successRatePercentage >= 90 ? 'Vượt SLA' : 'Đang tối ưu',
      badgeColor: 'bg-[#FDF3D8] text-[#7A5300] border-[#ECE6DA]',
      icon: GiftIcon,
      iconBg: 'bg-[#FDF3D8] text-[#7A5300]',
      accentBar: 'bg-[#EF6B5B]',
    },
    {
      title: 'Ngân sách tìm kiếm TB',
      value: stats
        ? `${Math.round((stats.averageBudget.avgBudgetMin + stats.averageBudget.avgBudgetMax) / 2000).toLocaleString('vi-VN')}k`
        : '...',
      subText: stats
        ? `${(stats.averageBudget.avgBudgetMin / 1000).toFixed(0)}k – ${(stats.averageBudget.avgBudgetMax / 1000).toFixed(0)}k đ`
        : 'Đang tải...',
      badge: 'Sweet Spot Proximity',
      badgeColor: 'bg-[#F3EFE6] text-[#23272D] border-[#ECE6DA]',
      icon: CoinIcon,
      iconBg: 'bg-[#FDE8E1] text-[#D95D4C]',
      accentBar: 'bg-[#D95D4C]',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="group relative overflow-hidden rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#EF6B5B]/40 hover:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.08)]"
          >
            {/* Top accent bar */}
            <div
              className={`absolute inset-x-0 top-0 h-1 ${card.accentBar} opacity-80 transition-opacity group-hover:opacity-100`}
            />

            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold tracking-wider text-[#7D828A] uppercase">
                  {card.title}
                </span>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${card.badgeColor}`}
                  >
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current opacity-70" />
                    {card.badge}
                  </span>
                </div>
              </div>

              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-xs transition-transform duration-300 group-hover:scale-105 ${card.iconBg}`}
              >
                <Icon size={22} strokeWidth={2.4} />
              </div>
            </div>

            <div className="mt-4">
              <div className="text-3xl font-black tracking-tight text-[#23272D]">
                {isLoading ? (
                  <span className="inline-block h-8 w-24 animate-pulse rounded-lg bg-[#F3EFE6]" />
                ) : (
                  card.value
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#7D828A]">
                <span>{card.subText}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
