/**
 * Tab 5 Admin Portal: Thống kê lượt click Affiliate toàn Catalog (ADM04).
 */

'use client';

import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { AffiliateStatsResponse } from '../../types';
import { formatMerchantDisplayName } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';
import { AdminAffiliateApiSyncCard } from './AdminAffiliateApiSyncCard';

const t = createCatalogTranslator('AdminCatalog');

/**
 * Hiển thị 4 thẻ KPI Affiliate, phân bổ theo sàn/màn hình nguồn và bảng Top sản phẩm.
 *
 * @param props - Số liệu Affiliate từ GET /api/v1/admin/catalog/affiliate-stats.
 * @returns Giao diện Tab 5 Thống kê Affiliate.
 */
export const AdminAffiliateStatsTab = (props: {
  stats: AffiliateStatsResponse | null;
  isLoading: boolean;
  onSynced?: () => void;
}) => {
  if (props.isLoading && !props.stats) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="h-28 animate-pulse rounded-[24px] bg-white" />
        ))}
      </div>
    );
  }

  if (!props.stats) {
    return (
      <div className="rounded-[24px] border border-[#ECE6DA] bg-white p-8 text-center text-sm font-semibold text-[#7D828A]">
        {t('affiliate_empty')}
      </div>
    );
  }

  const totalClicksDenominator = Math.max(1, props.stats.totalClicks);
  const totalSourceClicks = Math.max(
    1,
    props.stats.bySourceScreen.reduce((sum, item) => sum + item.totalClicks, 0),
  );

  const kpis = [
    {
      label: t('kpi_total_products'),
      value: props.stats.totalProducts.toLocaleString('vi-VN'),
      tone: 'bg-[#FCF9F2] text-[#23272D]',
    },
    {
      label: t('kpi_active_products'),
      value: props.stats.activeProducts.toLocaleString('vi-VN'),
      tone: 'bg-[#ECFDF5] text-[#15803D]',
    },
    {
      label: t('kpi_total_clicks'),
      value: props.stats.totalClicks.toLocaleString('vi-VN'),
      tone: 'bg-[#FDE8E1] text-[#D95D4C]',
    },
    {
      label: t('kpi_clicks_7d'),
      value: props.stats.clicksLast7Days.toLocaleString('vi-VN'),
      tone: 'bg-[#FDF3D8] text-[#7A5300]',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* 4 Thẻ KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="flex flex-col justify-between gap-3 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-xs"
          >
            <span className="text-xs font-extrabold tracking-wide text-[#7D828A] uppercase">
              {kpi.label}
            </span>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-black text-[#23272D]">{kpi.value}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${kpi.tone}`}>
                ADM04
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Đồng bộ dữ liệu sản phẩm Affiliate qua API (M03 · FN-M03-04) */}
      <AdminAffiliateApiSyncCard onSynced={props.onSynced} />

      {/* Phân bổ theo Sàn TMĐT & Màn hình nguồn */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-6 shadow-xs">
          <h3 className="text-base font-black text-[#23272D]">{t('affiliate_by_merchant')}</h3>
          <div className="flex flex-col gap-3.5">
            {props.stats.byMerchant.map((entry) => {
              const share = Math.round((entry.totalClicks / totalClicksDenominator) * 100);
              return (
                <div key={entry.merchantSource} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#23272D]">
                      {formatMerchantDisplayName(entry.merchantSource)} ({entry.productCount} SP)
                    </span>
                    <span className="text-[#EF6B5B]">
                      {entry.totalClicks.toLocaleString('vi-VN')} ({share}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                    <div
                      className="h-full rounded-full bg-[#EF6B5B]"
                      style={{ width: `${Math.min(100, Math.max(4, share))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-6 shadow-xs">
          <h3 className="text-base font-black text-[#23272D]">{t('affiliate_by_source')}</h3>
          {props.stats.bySourceScreen.length === 0 ? (
            <p className="py-6 text-center text-xs font-semibold text-[#7D828A]">
              {t('affiliate_source_empty')}
            </p>
          ) : (
            <div className="flex flex-col gap-3.5">
              {props.stats.bySourceScreen.map((entry) => {
                const share = Math.round((entry.totalClicks / totalSourceClicks) * 100);
                return (
                  <div key={entry.sourceScreen} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="font-mono text-[#23272D]">{entry.sourceScreen}</span>
                      <span className="text-[#7A5300]">
                        {entry.totalClicks.toLocaleString('vi-VN')} ({share}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE6]">
                      <div
                        className="h-full rounded-full bg-[#F2B544]"
                        style={{ width: `${Math.min(100, Math.max(4, share))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Top sản phẩm được mở link mua nhiều nhất */}
      <section className="overflow-hidden rounded-[24px] border border-[#ECE6DA] bg-white shadow-xs">
        <div className="border-b border-[#ECE6DA] px-6 py-4">
          <h3 className="text-base font-black text-[#23272D]">{t('affiliate_top_products')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE6DA] bg-[#FCF9F2] text-[11px] font-extrabold text-[#7D828A] uppercase">
                <th className="px-4 py-3">#</th>
                <th className="px-3 py-3">{t('col_product')}</th>
                <th className="px-3 py-3">{t('col_sku')}</th>
                <th className="px-3 py-3">{t('col_merchant')}</th>
                <th className="px-3 py-3 text-right">{t('col_price')}</th>
                <th className="px-4 py-3 text-right">{t('col_clicks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {props.stats.topTrendingProducts.map((item, idx) => (
                <tr key={item.id} className="hover:bg-[#FCF9F2]/60">
                  <td className="px-4 py-3 font-black text-[#7D828A]">#{idx + 1}</td>
                  <td className="px-3 py-3 font-bold text-[#23272D]">{item.name}</td>
                  <td className="px-3 py-3 font-mono text-xs text-[#4B5058]">{item.sku}</td>
                  <td className="px-3 py-3 text-xs font-semibold text-[#4B5058]">
                    {formatMerchantDisplayName(item.merchantSource)}
                  </td>
                  <td className="px-3 py-3 text-right font-bold text-[#23272D]">
                    {formatCurrencyVnd(item.price)}
                  </td>
                  <td className="px-4 py-3 text-right font-black text-[#EF6B5B]">
                    {item.clickCount.toLocaleString('vi-VN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
