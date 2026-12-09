/**
 * Bảng tổng quan quản trị thời gian thực (/admin) kết nối trực tiếp SVC-1, SVC-2, SVC-3 và SVC-5.
 */

'use client';

import { useEffect, useState } from 'react';
import { AdminPageHeader } from '@/components/admin';
import { CoinIcon, GiftIcon, SparkleIcon, StarIcon, UsersIcon } from '@/components/icons';
import { Badge } from '@/components/ui';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import { adminMatchingApi } from '@/features/admin-matching/services/adminMatchingApi';
import { adminUsersApi } from '@/features/admin-users/services/adminUsersApi';
import { AdminDashboardAffiliatePanel } from '@/features/catalog/components/admin/AdminDashboardAffiliatePanel';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { AffiliateStatsResponse } from '@/features/catalog/types';
import { formatMerchantDisplayName } from '@/features/catalog/utils/catalogHelpers';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

type LiveOverviewMetrics = {
  totalMatchSessions: number;
  matchSuccessRate: number;
  activeUsersCount: number;
  hasMoreUsers: boolean;
  totalAffiliateClicks: number;
  clicksLast7Days: number;
  paidRevenueVnd: number;
  paidOrdersCount: number;
  affiliateStats: AffiliateStatsResponse | null;
};

const INITIAL_METRICS: LiveOverviewMetrics = {
  totalMatchSessions: 0,
  matchSuccessRate: 0,
  activeUsersCount: 0,
  hasMoreUsers: false,
  totalAffiliateClicks: 0,
  clicksLast7Days: 0,
  paidRevenueVnd: 0,
  paidOrdersCount: 0,
  affiliateStats: null,
};

const unwrapSettled = <T,>(result: PromiseSettledResult<T>): T | null =>
  result.status === 'fulfilled' ? result.value : null;

const sumPaidRevenue = (items: { amount: number; amountPaid: number }[]): number => {
  let total = 0;
  for (const payment of items) {
    total += payment.amountPaid > 0 ? payment.amountPaid : payment.amount;
  }
  return total;
};

const fetchLiveOverviewMetrics = async (): Promise<LiveOverviewMetrics> => {
  const [matchingRes, usersRes, affiliateRes, paymentsRes] = await Promise.allSettled([
    adminMatchingApi.getStats(),
    adminUsersApi.getUsers({ page: 1, limit: 50 }),
    catalogApi.getAffiliateStats(),
    adminBillingService.getPayments({ page: 1, limit: 50, status: 'PAID' }),
  ]);

  const matchingStats = unwrapSettled(matchingRes);
  const usersData = unwrapSettled(usersRes);
  const affiliateStats = unwrapSettled(affiliateRes);
  const paymentsData = unwrapSettled(paymentsRes);
  const paidItems = paymentsData?.items ?? [];

  return {
    totalMatchSessions: matchingStats?.totalSessions ?? 0,
    matchSuccessRate: matchingStats?.successRatePercentage ?? 0,
    activeUsersCount: usersData?.data.length ?? 0,
    hasMoreUsers: Boolean(usersData?.hasNextPage),
    totalAffiliateClicks: affiliateStats?.totalClicks ?? 0,
    clicksLast7Days: affiliateStats?.clicksLast7Days ?? 0,
    paidRevenueVnd: sumPaidRevenue(paidItems),
    paidOrdersCount: paymentsData?.meta.total ?? paidItems.length,
    affiliateStats,
  };
};

/**
 * Hiển thị 4 thẻ KPI tổng quan, khối đối soát Affiliate SVC-2 và bảng Top sản phẩm thật từ Backend.
 *
 * @returns Giao diện tổng quan quản trị hoàn toàn dùng dữ liệu thật.
 */
export const AdminOverviewDashboardClient = () => {
  const [metrics, setMetrics] = useState<LiveOverviewMetrics>(INITIAL_METRICS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadLiveOverview = async () => {
      const nextMetrics = await fetchLiveOverviewMetrics();
      if (!active) {
        return;
      }
      setMetrics(nextMetrics);
      setIsLoading(false);
    };

    void loadLiveOverview();
    return () => {
      active = false;
    };
  }, []);

  const kpis = [
    {
      label: 'Tổng lượt Match quà',
      value: isLoading ? '...' : metrics.totalMatchSessions.toLocaleString('vi-VN'),
      change: isLoading
        ? 'Đang tải từ SVC-3...'
        : `Tỷ lệ hoàn tất ${metrics.matchSuccessRate.toFixed(0)}%`,
      icon: SparkleIcon,
      color: 'bg-[#FDE8E1] text-[#EF6B5B]',
    },
    {
      label: 'Tài khoản hệ thống',
      value: isLoading
        ? '...'
        : `${metrics.activeUsersCount.toLocaleString('vi-VN')}${metrics.hasMoreUsers ? '+' : ''}`,
      change: isLoading ? 'Đang tải từ SVC-1...' : 'Dữ liệu trực tiếp user_db',
      icon: UsersIcon,
      color: 'bg-[#FDE8E1] text-[#D95D4C]',
    },
    {
      label: 'Lượt click sàn TMĐT',
      value: isLoading ? '...' : metrics.totalAffiliateClicks.toLocaleString('vi-VN'),
      change: isLoading
        ? 'Đang tải từ SVC-2...'
        : `+${metrics.clicksLast7Days.toLocaleString('vi-VN')} lượt trong 7 ngày`,
      icon: GiftIcon,
      color: 'bg-[#FDF3D8] text-[#D95D4C]',
    },
    {
      label: 'Doanh thu gói PRO',
      value: isLoading ? '...' : formatCurrencyVnd(metrics.paidRevenueVnd),
      change: isLoading
        ? 'Đang tải từ SVC-5...'
        : `${metrics.paidOrdersCount.toLocaleString('vi-VN')} giao dịch đã thanh toán`,
      icon: CoinIcon,
      color: 'bg-[#ECFDF5] text-[#15803D]',
    },
  ];

  const topProducts = metrics.affiliateStats?.topTrendingProducts ?? [];

  return (
    <div className="flex w-full flex-col gap-6">
      <AdminPageHeader
        title="Bảng điều khiển"
        description="Theo dõi hoạt động gợi ý quà, lưu lượng affiliate và tương tác người dùng trực tiếp từ hệ thống Microservices."
      />

      {/* Live KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-[#7D828A] uppercase">
                  {kpi.label}
                </span>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.color}`}
                >
                  <Icon size={20} strokeWidth={2.2} />
                </div>
              </div>

              <div>
                <div className="text-2xl font-black tracking-tight text-[#23272D] tabular-nums sm:text-3xl">
                  {kpi.value}
                </div>
                <div className="mt-1 text-xs font-semibold text-[#15803D]">{kpi.change}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live SVC-2 Affiliate Stats Panel (ADM04) */}
      <AdminDashboardAffiliatePanel />

      {/* Live Top Products Table */}
      <div className="rounded-[24px] border border-[#ECE6DA] bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#23272D]">Top sản phẩm được click nhiều nhất</h2>
          <Badge variant="tag">Dữ liệu thật catalog_db</Badge>
        </div>

        {topProducts.length === 0 ? (
          <p className="py-6 text-center text-sm font-medium text-[#7D828A]">
            {isLoading
              ? 'Đang tải danh sách sản phẩm nổi bật từ SVC-2...'
              : 'Chưa có dữ liệu lượt click sản phẩm nào.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECE6DA] text-xs font-bold text-[#7D828A] uppercase">
                  <th className="min-w-[180px] px-2 py-3">Sản phẩm</th>
                  <th className="px-2 py-3 whitespace-nowrap">Sàn TMĐT</th>
                  <th className="px-2 py-3 text-right whitespace-nowrap">Giá bán</th>
                  <th className="px-2 py-3 text-right whitespace-nowrap">Đánh giá</th>
                  <th className="px-2 py-3 text-right whitespace-nowrap">Click mua</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA]">
                {topProducts.slice(0, 8).map((gift) => (
                  <tr key={gift.id} className="transition-colors hover:bg-[#FCF9F2]/60">
                    <td className="max-w-[260px] min-w-[180px] px-2 py-3.5 font-bold text-[#23272D]">
                      <span className="line-clamp-2" title={gift.name}>
                        {gift.name}
                      </span>
                    </td>
                    <td className="px-2 py-3.5 font-semibold whitespace-nowrap text-[#7D828A]">
                      {formatMerchantDisplayName(gift.merchantSource)}
                    </td>
                    <td className="px-2 py-3.5 text-right font-semibold whitespace-nowrap text-[#23272D] tabular-nums">
                      {formatCurrencyVnd(gift.price)}
                    </td>
                    <td className="px-2 py-3.5 text-right font-semibold whitespace-nowrap text-[#23272D] tabular-nums">
                      <span className="inline-flex items-center justify-end gap-1">
                        <span>{gift.rating.toFixed(1)}</span>
                        <StarIcon size={13} className="shrink-0 fill-current text-gm-coin" />
                      </span>
                    </td>
                    <td className="px-2 py-3.5 text-right font-black whitespace-nowrap text-[#EF6B5B] tabular-nums">
                      {gift.clickCount.toLocaleString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
