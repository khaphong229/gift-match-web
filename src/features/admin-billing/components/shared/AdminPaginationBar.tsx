'use client';

/**
 * Thanh phân trang dùng chung cho các bảng quản trị Admin Billing & Gift Coin (`M09` & `M10`).
 */

import { useTranslations } from 'next-intl';
import { AppIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import type { AdminPaginationMetaDto } from '@/features/admin-billing/types/adminCommon.types';

/**
 * Renders standardized pagination controls for Admin list views.
 *
 * @param props - Pagination metadata, loading flag, and page-change callback.
 * @returns Responsive pagination bar.
 */
export const AdminPaginationBar = (props: {
  meta: AdminPaginationMetaDto;
  isLoading: boolean;
  onPageChange: (nextPage: number) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const safeTotalPages = Math.max(1, props.meta.totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DED6] bg-[#FAF8F4]/60 px-4 py-3 sm:px-5">
      <span className="text-xs font-semibold text-[#5B6170]">
        {t('pagination_summary', {
          page: props.meta.page,
          totalPages: safeTotalPages,
          total: props.meta.total,
        })}
      </span>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasPrev || props.isLoading}
          leftIcon={<AppIcon name="chevron-left" size={15} />}
          onClick={() => {
            props.onPageChange(Math.max(1, props.meta.page - 1));
          }}
        >
          {t('pagination_prev')}
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasNext || props.isLoading}
          rightIcon={<AppIcon name="chevron-right" size={15} />}
          onClick={() => {
            props.onPageChange(props.meta.page + 1);
          }}
        >
          {t('pagination_next')}
        </Button>
      </div>
    </div>
  );
};
