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
    <section className="flex flex-col gap-5 rounded-[24px] border border-[#ECE6DA] bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDE8E1] text-[#D95D4C]">
            <GiftIcon size={20} />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#23272D]">{t('dashboard_live_title')}</h2>
            <p className="text-xs font-medium text-[#7D828A]">
              {t('dashboard_live_summary', {
                products: stats.activeProducts,
                clicks: stats.totalClicks,
                clicks7d: stats.clicksLast7Days,
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="tag">SVC-2 Live</Badge>
          <Link
            href="/admin/products?tab=affiliate"
            className="inline-flex items-center gap-1 rounded-full bg-[#FDE8E1] px-3.5 py-1.5 text-xs font-extrabold text-[#D95D4C] hover:bg-[#EF6B5B] hover:text-white"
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
              <th className="px-2 py-2.5">{t('col_product')}</th>
              <th className="px-2 py-2.5">{t('col_merchant')}</th>
              <th className="px-2 py-2.5 text-right">{t('col_price')}</th>
              <th className="px-2 py-2.5 text-right">{t('col_clicks')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE6DA]">
            {stats.topTrendingProducts.slice(0, 5).map((item) => (
              <tr key={item.id} className="hover:bg-[#FCF9F2]/60">
                <td className="px-2 py-3 font-bold text-[#23272D]">{item.name}</td>
                <td className="px-2 py-3 text-xs font-semibold text-[#7D828A]">
                  {formatMerchantDisplayName(item.merchantSource)}
                </td>
                <td className="px-2 py-3 text-right font-semibold text-[#23272D]">
                  {formatCurrencyVnd(item.price)}
                </td>
                <td className="px-2 py-3 text-right font-black text-[#EF6B5B]">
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
