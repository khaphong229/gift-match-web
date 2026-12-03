'use client';

import { AdminStatCard, AdminStatGrid } from '@/components/admin';
import type { UserItem } from '../types';

/**
 * Renders 4 summary KPI cards computed from the currently loaded page of users.
 *
 * @param props - Current page number, loaded user items, and loading indicator.
 * @returns Responsive 4-column KPI grid.
 */
export const AdminUsersKpiGrid = (props: {
  page: number;
  users: UserItem[];
  isLoading: boolean;
}) => {
  const adminCount = props.users.filter((item) => item.role?.id === 1).length;
  const activeCount = props.users.filter((item) => item.status?.id === 1).length;
  const paidTierCount = props.users.filter(
    (item) => item.subscriptionTier === 'PLUS' || item.subscriptionTier === 'PRO',
  ).length;

  return (
    <AdminStatGrid>
      <AdminStatCard
        label={`Hiển thị (Trang ${props.page})`}
        value={props.users.length.toLocaleString('vi-VN')}
        isLoading={props.isLoading}
      />
      <AdminStatCard
        label="Tài khoản Admin"
        value={adminCount.toLocaleString('vi-VN')}
        tone="primary"
        isLoading={props.isLoading}
      />
      <AdminStatCard
        label="Đang hoạt động"
        value={activeCount.toLocaleString('vi-VN')}
        tone="success"
        isLoading={props.isLoading}
      />
      <AdminStatCard
        label="Gói PLUS / PRO"
        value={paidTierCount.toLocaleString('vi-VN')}
        tone="warning"
        isLoading={props.isLoading}
      />
    </AdminStatGrid>
  );
};
