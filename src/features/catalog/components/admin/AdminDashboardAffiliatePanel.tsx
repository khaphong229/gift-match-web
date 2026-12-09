/**
 * Widget tổng quan Affiliate trực tiếp từ SVC-2 (ADM04) gắn trên trang Dashboard /admin.
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon, GiftIcon } from '@/components/icons';
import { Badge } from '@/components/ui';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { catalogApi } from '../../services/catalogApi';
import type { AffiliateStatsResponse } from '../../types';
import { formatMerchantDisplayName } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

/**
 * Hiển thị số liệu thực tế lượt click Affiliate và Top sản phẩm từ GET /admin/catalog/affiliate-stats.
 *
 * @returns Khu vực thống kê Affiliate thật trên /admin.
 */
export const AdminDashboardAffiliatePanel = () => {
  const [stats, setStats] = useState<AffiliateStatsResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await catalogApi.getAffiliateStats();
        if (mounted) {
          setStats(res);
        }
      } catch {
        // Không làm gãy trang /admin khi chưa đăng nhập Admin hoặc SVC-2 tạm tắt
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  if (!stats) {
    return null;
  }

  return (
    <section className="flex flex-col gap-5 rounded-[24px] border border-[#ECE6DA] bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDE8E1] text-[#D95D4C]">
            <GiftIcon size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-[#23272D]">{t('dashboard_live_title')}</h2>
            <p className="text-xs font-medium text-[#7D828A]">
              {t('dashboard_live_summary', {
                products: stats.activeProducts.toLocaleString('vi-VN'),
                clicks: stats.totalClicks.toLocaleString('vi-VN'),
                clicks7d: stats.clicksLast7Days.toLocaleString('vi-VN'),
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="tag">SVC-2 Live</Badge>
          <Link
            href="/admin/affiliate-stats"
            className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[#FDE8E1] px-3.5 py-2 text-xs font-extrabold text-[#D95D4C] hover:bg-[#EF6B5B] hover:text-white sm:min-h-0 sm:py-1.5"
          >
            <span>{t('dashboard_open_catalog_admin')}</span>
            <ArrowRightIcon size={13} />
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#ECE6DA] text-xs font-bold text-[#7D828A] uppercase">
              <th className="min-w-[180px] px-2 py-2.5">{t('col_product')}</th>
              <th className="px-2 py-2.5 whitespace-nowrap">{t('col_merchant')}</th>
              <th className="px-2 py-2.5 text-right whitespace-nowrap">{t('col_price')}</th>
              <th className="px-2 py-2.5 text-right whitespace-nowrap">{t('col_clicks')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE6DA]">
            {stats.topTrendingProducts.slice(0, 5).map((item) => (
              <tr key={item.id} className="hover:bg-[#FCF9F2]/60">
                <td className="max-w-[260px] min-w-[180px] px-2 py-3 font-bold text-[#23272D]">
                  <span className="line-clamp-2" title={item.name}>
                    {item.name}
                  </span>
                </td>
                <td className="px-2 py-3 text-xs font-semibold whitespace-nowrap text-[#7D828A]">
                  {formatMerchantDisplayName(item.merchantSource)}
                </td>
                <td className="px-2 py-3 text-right font-semibold whitespace-nowrap text-[#23272D] tabular-nums">
                  {formatCurrencyVnd(item.price)}
                </td>
                <td className="px-2 py-3 text-right font-black whitespace-nowrap text-[#EF6B5B] tabular-nums">
                  {item.clickCount.toLocaleString('vi-VN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
