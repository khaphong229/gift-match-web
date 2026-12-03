'use client';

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

  const cards = [
    {
      label: `Hiển thị (Trang ${props.page})`,
      value: props.users.length.toLocaleString('vi-VN'),
      cardClassName: 'bg-[#FFFFFF]',
      valueClassName: 'text-[#1C1F26]',
    },
    {
      label: 'Tài khoản Admin',
      value: adminCount.toLocaleString('vi-VN'),
      cardClassName: 'bg-[#ECEEFB]',
      valueClassName: 'text-[#3B44B0]',
    },
    {
      label: 'Đang hoạt động',
      value: activeCount.toLocaleString('vi-VN'),
      cardClassName: 'bg-[#E2F1EE]',
      valueClassName: 'text-[#0A5F52]',
    },
    {
      label: 'Gói PLUS / PRO',
      value: paidTierCount.toLocaleString('vi-VN'),
      cardClassName: 'bg-[#FCE8E2]',
      valueClassName: 'text-[#B5432C]',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className={`rounded-2xl px-4.5 py-4 ${card.cardClassName}`}>
          <div className="text-[13px] font-medium text-[#5B6170]">{card.label}</div>
          <div className={`mt-1 text-[26px] leading-tight font-bold ${card.valueClassName}`}>
            {props.isLoading ? (
              <span className="inline-block h-7 w-16 animate-pulse rounded-lg bg-[#E2DED6]/60" />
            ) : (
              card.value
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
