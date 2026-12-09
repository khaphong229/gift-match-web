/**
 * Màn hình Admin 03d / Thống kê Affiliate & Top Trending (/admin/affiliate-stats — Figma 115:2588).
 *
 * Kết nối trực tiếp SVC-2 (`GET /api/v1/admin/catalog/affiliate-stats?period=7d|30d|month`).
 */

'use client';

import { useEffect, useState } from 'react';
import { AdminPageHeader } from '@/components/admin';
import { InlineAlert, StatCard } from '@/components/ui';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { catalogApi } from '../../services/catalogApi';
import type {
  AffiliateDailyClickStat,
  AffiliateProductTrackingStat,
  AffiliateStatsPeriod,
  AffiliateStatsResponse,
} from '../../types';
import { formatMerchantDisplayName, resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

const PERIOD_OPTIONS: { id: AffiliateStatsPeriod; label: string }[] = [
  { id: '7d', label: '7 ngày qua' },
  { id: '30d', label: '30 ngày' },
  { id: 'month', label: 'Tháng này' },
];

type ChartSlot = {
  key: string;
  day: string;
  subLabel?: string;
  fullName: string;
  clicks: number;
};

const WEEKDAY_META: { day: string; fullName: string }[] = [
  { day: 'CN', fullName: 'Chủ nhật' },
  { day: 'T2', fullName: 'Thứ 2' },
  { day: 'T3', fullName: 'Thứ 3' },
  { day: 'T4', fullName: 'Thứ 4' },
  { day: 'T5', fullName: 'Thứ 5' },
  { day: 'T6', fullName: 'Thứ 6' },
  { day: 'T7', fullName: 'Thứ 7' },
];

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

const parseIsoDateUtc = (isoDate: string): Date | null => {
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return null;
  }
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  return new Date(Date.UTC(year, month - 1, day));
};

const buildEmptyWeekdaySlots = (): ChartSlot[] =>
  WEEKDAY_ORDER.map((dayIndex) => {
    const meta = WEEKDAY_META[dayIndex] ?? { day: 'T2', fullName: 'Thứ 2' };
    return {
      key: meta.day,
      day: meta.day,
      fullName: meta.fullName,
      clicks: 0,
    };
  });

const buildChartSeries = (
  dailyClicks: AffiliateDailyClickStat[] | undefined,
  period: AffiliateStatsPeriod,
): ChartSlot[] => {
  if (!dailyClicks || dailyClicks.length === 0) {
    return buildEmptyWeekdaySlots();
  }

  if (period === '7d') {
    return dailyClicks.slice(-7).map((entry) => {
      const parsed = parseIsoDateUtc(entry.date);
      const dayIndex = parsed ? parsed.getUTCDay() : 1;
      const meta = WEEKDAY_META[dayIndex] ?? { day: 'T2', fullName: 'Thứ 2' };
      const [, month = '', day = ''] = entry.date.split('-');
      const shortDate = month && day ? `${day}/${month}` : '';
      return {
        key: entry.date,
        day: meta.day,
        subLabel: shortDate,
        fullName: shortDate ? `${meta.fullName} (${shortDate})` : meta.fullName,
        clicks: Math.max(0, entry.totalClicks),
      };
    });
  }

  const buckets = new Map<number, number>();
  for (const dayIndex of WEEKDAY_ORDER) {
    buckets.set(dayIndex, 0);
  }
  for (const entry of dailyClicks) {
    const parsed = parseIsoDateUtc(entry.date);
    if (!parsed) {
      continue;
    }
    const dayIndex = parsed.getUTCDay();
    buckets.set(dayIndex, (buckets.get(dayIndex) ?? 0) + Math.max(0, entry.totalClicks));
  }

  return WEEKDAY_ORDER.map((dayIndex) => {
    const meta = WEEKDAY_META[dayIndex] ?? { day: 'T2', fullName: 'Thứ 2' };
    return {
      key: meta.day,
      day: meta.day,
      fullName: meta.fullName,
      clicks: buckets.get(dayIndex) ?? 0,
    };
  });
};

const sumClicks = (entries: { totalClicks: number }[]): number => {
  let total = 0;
  for (const entry of entries) {
    total += entry.totalClicks;
  }
  return total;
};

const computeGigiSharePercent = (stats: AffiliateStatsResponse | null): number => {
  if (!stats) {
    return 0;
  }
  const totalSourceClicks = sumClicks(stats.bySourceScreen);
  if (totalSourceClicks <= 0) {
    return 0;
  }
  let matchingClicks = 0;
  for (const entry of stats.bySourceScreen) {
    if (entry.sourceScreen.toUpperCase().includes('MATCH')) {
      matchingClicks += entry.totalClicks;
    }
  }
  return (matchingClicks / totalSourceClicks) * 100;
};

const buildProductTrackingMap = (
  list?: AffiliateProductTrackingStat[],
): Map<number, AffiliateProductTrackingStat> => {
  const map = new Map<number, AffiliateProductTrackingStat>();
  for (const row of list ?? []) {
    map.set(row.productId, row);
  }
  return map;
};

const computeAffiliateSummary = (
  stats: AffiliateStatsResponse | null,
  period: AffiliateStatsPeriod,
  isLoading: boolean,
) => {
  const selectedPeriod = PERIOD_OPTIONS.find((opt) => opt.id === period) ?? PERIOD_OPTIONS[0];
  const sortedMerchants = [...(stats?.byMerchant ?? [])].toSorted(
    (a, b) => b.totalClicks - a.totalClicks,
  );
  const totalMerchantClicks = Math.max(1, sumClicks(sortedMerchants));
  const [topMerchant] = sortedMerchants;
  const topMerchantShare = topMerchant
    ? Math.round((topMerchant.totalClicks / totalMerchantClicks) * 100)
    : 0;
  const secondaryMerchantsHint = sortedMerchants
    .slice(1, 3)
    .map(
      (entry) =>
        `${formatMerchantDisplayName(entry.merchantSource)} ${Math.round((entry.totalClicks / totalMerchantClicks) * 100)}%`,
    )
    .join(' · ');

  let topMerchantLabel = 'Chưa có dữ liệu';
  if (isLoading && !stats) {
    topMerchantLabel = '...';
  } else if (topMerchant) {
    topMerchantLabel = `${formatMerchantDisplayName(topMerchant.merchantSource)} · ${topMerchantShare}%`;
  }

  const dailySeries = buildChartSeries(stats?.dailyClicks, period);
  const maxDayClicks = Math.max(1, ...dailySeries.map((slot) => slot.clicks));

  let peakSlot = dailySeries[0] ?? {
    key: 'T2',
    day: 'T2',
    fullName: 'Thứ 2',
    clicks: 0,
  };
  for (const slot of dailySeries) {
    if (slot.clicks > peakSlot.clicks) {
      peakSlot = slot;
    }
  }

  const periodClicks = stats?.periodClicks ?? stats?.clicksLast7Days ?? 0;

  return {
    selectedPeriodLabel: selectedPeriod?.label ?? '7 ngày qua',
    periodClicks,
    gigiCtrPercent: computeGigiSharePercent(stats),
    topMerchantLabel,
    secondaryMerchantsHint,
    dailySeries,
    maxDayClicks,
    peakSlot,
    trackingByProductId: buildProductTrackingMap(stats?.topProductTracking),
  };
};

/**
 * Hiển thị màn hình Thống kê Affiliate & Top Trending (ADM04) chuẩn Figma 115:2588.
 *
 * @returns Màn hình Admin 03d gồm 3 KPI, biểu đồ cột theo ngày từ dữ liệu thật và bảng Top sản phẩm Trending.
 */
export const AdminAffiliateStatsTab = () => {
  const [stats, setStats] = useState<AffiliateStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [period, setPeriod] = useState<AffiliateStatsPeriod>('7d');

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const res = await catalogApi.getAffiliateStats(period);
        if (!active) {
          return;
        }
        setStats(res);
        setErrorMsg(null);
      } catch (error) {
        if (!active) {
          return;
        }
        setErrorMsg(resolveCatalogErrorMessage(error, t('workspace_load_error')).message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void loadStats();
    return () => {
      active = false;
    };
  }, [period]);

  const summary = computeAffiliateSummary(stats, period, isLoading);
  const topProducts = stats?.topTrendingProducts.slice(0, 10) ?? [];

  return (
    <div className="flex w-full flex-col gap-5 pb-12">
      {/* Header chuẩn Figma 115:2676 */}
      <AdminPageHeader
        title="Thống kê Affiliate & Sản phẩm nổi bật"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {PERIOD_OPTIONS.map((option) => {
              const isActive = period === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setPeriod(option.id);
                  }}
                  className={`inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3.5 text-xs transition-colors sm:h-[34px] sm:min-h-0 ${
                    isActive
                      ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                      : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        }
      />

      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}

      {/* Hàng 3 KPI StatCard chuẩn Figma 115:2681 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Tổng lượt click Affiliate"
          value={isLoading && !stats ? '...' : (stats?.totalClicks ?? 0).toLocaleString('vi-VN')}
          delta={
            stats
              ? `${summary.periodClicks.toLocaleString('vi-VN')} lượt ghi nhận trực tiếp (${summary.selectedPeriodLabel})`
              : 'Đang đồng bộ'
          }
          deltaTone="success"
        />
        <StatCard
          label="Tỉ lệ click qua gợi ý GiGi"
          value={isLoading && !stats ? '...' : `${summary.gigiCtrPercent.toFixed(1)}%`}
          delta="Tỉ trọng click qua gợi ý GiGi"
          deltaTone="success"
        />
        <StatCard
          label="Sàn dẫn đầu"
          value={summary.topMerchantLabel}
          delta={
            summary.secondaryMerchantsHint || `${stats?.activeProducts ?? 0} sản phẩm đang bán`
          }
          deltaTone="success"
        />
      </div>

      {/* Biểu đồ cột theo ngày từ bảng affiliate_click thực tế (Figma 115:2694) */}
      <section className="flex flex-col gap-4 rounded-[20px] border border-gm-outline bg-white px-4 py-4 sm:px-6 sm:py-[18px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-gm-ink">Lượt click sang sàn TMĐT theo ngày</h2>
          <span className="text-xs font-semibold text-gm-primary-ink">
            {summary.peakSlot.clicks > 0
              ? `Đỉnh cao: ${summary.peakSlot.fullName} · ${summary.peakSlot.clicks.toLocaleString('vi-VN')} click`
              : 'Chưa có lượt click trong kỳ này'}
          </span>
        </div>

        <div className="grid h-[156px] grid-cols-7 items-end gap-3 pt-4">
          {summary.dailySeries.map((slot) => {
            const isPeak = slot.key === summary.peakSlot.key && slot.clicks > 0;
            const barHeightPercent =
              slot.clicks > 0
                ? Math.max(18, Math.round((slot.clicks / summary.maxDayClicks) * 100))
                : 8;
            return (
              <div key={slot.key} className="flex h-full flex-col items-center justify-end gap-1.5">
                <span className="text-[11px] font-semibold text-gm-ink-muted tabular-nums">
                  {slot.clicks.toLocaleString('vi-VN')}
                </span>
                <div className="flex h-[88px] w-full max-w-[44px] items-end rounded-t-xl bg-gm-canvas">
                  <div
                    className={`w-full rounded-t-xl transition-all ${
                      isPeak ? 'bg-gm-primary' : 'bg-gm-primary-soft'
                    }`}
                    style={{ height: `${barHeightPercent}%` }}
                  />
                </div>
                <span
                  className={`text-xs font-bold ${isPeak ? 'text-gm-primary-ink' : 'text-gm-ink-secondary'}`}
                >
                  {slot.day}
                </span>
                {slot.subLabel ? (
                  <span className="text-[10px] font-medium text-gm-ink-muted tabular-nums">
                    {slot.subLabel}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bảng Top sản phẩm Trending chuẩn Figma 115:2727 */}
      <section className="overflow-hidden rounded-[20px] border border-gm-outline bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gm-outline px-4 py-4 sm:px-6">
          <h2 className="text-[15px] font-bold text-gm-ink">
            Top sản phẩm nổi bật theo lượt click
          </h2>
          <span className="text-xs text-gm-ink-secondary">Xếp hạng theo tổng lượt mở mua</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gm-outline bg-gm-surface-muted text-xs font-semibold text-gm-ink-secondary">
                <th className="w-16 px-4 py-2.5 whitespace-nowrap sm:px-6">Top</th>
                <th className="min-w-[180px] px-4 py-2.5">Tên sản phẩm</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Sàn TMĐT</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Giá bán</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Lượt click</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap sm:px-6">Tỉ lệ từ GiGi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gm-outline">
              {isLoading && !stats && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-xs font-semibold text-gm-ink-muted"
                  >
                    {t('loading_label')}
                  </td>
                </tr>
              )}

              {(!isLoading || stats) && topProducts.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-xs font-semibold text-gm-ink-muted"
                  >
                    {t('affiliate_empty')}
                  </td>
                </tr>
              )}

              {topProducts.map((item, idx) => {
                const tracking = summary.trackingByProductId.get(item.id);
                const itemCtr =
                  tracking && tracking.trackedClicks > 0
                    ? (tracking.matchingClicks / tracking.trackedClicks) * 100
                    : 0;
                return (
                  <tr key={item.id} className="transition-colors hover:bg-gm-canvas/60">
                    <td className="px-4 py-3.5 text-[13px] font-bold whitespace-nowrap text-gm-primary-ink sm:px-6">
                      #{idx + 1}
                    </td>
                    <td className="max-w-[260px] min-w-[180px] px-4 py-3.5 text-[13px] font-semibold text-gm-ink">
                      <span className="line-clamp-2" title={item.name}>
                        {item.name}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] whitespace-nowrap text-gm-ink">
                      {formatMerchantDisplayName(item.merchantSource)}
                    </td>
                    <td className="px-4 py-3.5 text-[13px] whitespace-nowrap text-gm-ink tabular-nums">
                      {formatCurrencyVnd(item.price)}
                    </td>
                    <td className="px-4 py-3.5 text-[13px] font-bold whitespace-nowrap text-gm-primary-ink tabular-nums">
                      {item.clickCount.toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[13px] whitespace-nowrap text-gm-ink tabular-nums sm:px-6">
                      {itemCtr.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
