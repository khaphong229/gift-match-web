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
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      icon: SparkleIcon,
      iconBg: 'bg-gradient-to-br from-emerald-50 to-teal-100 text-[#0E7C6B]',
      accentBar: 'from-[#0E7C6B] to-emerald-400',
    },
    {
      title: 'Phiên hoàn tất thành công',
      value: stats ? stats.completedSessions.toLocaleString('vi-VN') : '...',
      subText: `${stats?.failedCompensatedSessions ?? 0} phiên bồi hoàn`,
      badge: 'Saga Completed',
      badgeColor: 'bg-teal-50 text-teal-700 border-teal-200/80',
      icon: CheckIcon,
      iconBg: 'bg-gradient-to-br from-teal-50 to-emerald-100 text-[#1E6B3A]',
      accentBar: 'from-[#1E6B3A] to-teal-400',
    },
    {
      title: 'Tỉ lệ gợi ý thành công',
      value: stats ? `${stats.successRatePercentage}%` : '...',
      subText: 'Chuẩn SLA hệ thống >= 90%',
      badge: stats && stats.successRatePercentage >= 90 ? 'Vượt SLA' : 'Đang tối ưu',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200/80',
      icon: GiftIcon,
      iconBg: 'bg-gradient-to-br from-amber-50 to-orange-100 text-[#B45309]',
      accentBar: 'from-[#F2B544] to-amber-500',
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
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      icon: CoinIcon,
      iconBg: 'bg-gradient-to-br from-indigo-50 to-blue-100 text-[#3B44B0]',
      accentBar: 'from-[#3B44B0] to-indigo-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="group relative overflow-hidden rounded-2xl border border-[#E7E3DA] bg-gradient-to-b from-white to-[#FDFCFB] p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-[#DAD6CE] hover:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.08)]"
          >
            {/* Top accent gradient line */}
            <div
              className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${card.accentBar} opacity-80 transition-opacity group-hover:opacity-100`}
            />

            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold tracking-wider text-[#6F7582] uppercase">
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
              <div className="text-3xl font-black tracking-tight text-[#1C1F26]">
                {isLoading ? (
                  <span className="inline-block h-8 w-24 animate-pulse rounded-lg bg-gray-200" />
                ) : (
                  card.value
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#5B6170]">
                <span>{card.subText}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
