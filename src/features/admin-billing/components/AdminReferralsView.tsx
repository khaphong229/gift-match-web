'use client';

/**
 * MỤC 10 — Màn hình Theo dõi giới thiệu bạn bè (`/admin/referrals` — Read-Only):
 * - Bảng đối soát lời mời với thông tin `referrerUser` & `referredUser` đã làm giàu từ `SVC-1` (fallback `#userId`).
 */

import { useEffect, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  ADMIN_INPUT_CLASS,
  AdminDataCard,
  AdminPagination,
  AdminSearchInput,
  AdminStatCard,
  AdminStatGrid,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import type { SelectOption } from '@/components/ui';
import { Badge, InlineAlert, Select } from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import { AdminEnrichedUserCell } from '@/features/admin-billing/components/shared/AdminEnrichedUserCell';
import {
  clearAdminListErrors,
  fetchAdminReferrals,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminReferralListItemDto,
  AdminReferralsQueryParams,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

type ReferralStatusFilter = 'ALL' | NonNullable<AdminReferralsQueryParams['status']>;

const REFERRAL_STATUS_OPTIONS: SelectOption<ReferralStatusFilter>[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'REWARDED', label: 'Đã cộng thưởng' },
  { value: 'PENDING_ELIGIBILITY', label: 'Chờ đủ điều kiện' },
  { value: 'POLICY_BLOCKED', label: 'Chặn theo chính sách' },
  { value: 'EXPIRED', label: 'Hết hạn' },
];

/**
 * Maps a referral status code to a semantic `Badge` variant.
 *
 * @param status - Referral record status.
 * @returns Matching `Badge` variant.
 */
const resolveReferralBadgeVariant = (status: AdminReferralListItemDto['status']) => {
  if (status === 'REWARDED') {
    return 'success';
  }
  if (status === 'PENDING_ELIGIBILITY') {
    return 'warning';
  }
  if (status === 'POLICY_BLOCKED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Renders the Read-Only Admin Referral Tracking screen (`/admin/referrals`).
 *
 * @returns Paginated referral table with summary KPI grid.
 */
export const AdminReferralsView = () => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const refState = useAppSelector((state) => state.adminBilling.referrals);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [referralCode, setReferralCode] = useState('');
  const debouncedReferralCode = useDebouncedValue(referralCode, 300);
  const [referrerIdInput, setReferrerIdInput] = useState('');
  const debouncedReferrerIdInput = useDebouncedValue(referrerIdInput, 300);
  const [referredIdInput, setReferredIdInput] = useState('');
  const debouncedReferredIdInput = useDebouncedValue(referredIdInput, 300);
  const [statusFilter, setStatusFilter] = useState<ReferralStatusFilter>('ALL');

  const buildQuery = (targetPage = page): AdminReferralsQueryParams => {
    const r1 = parseOptionalFormInt(referrerIdInput);
    const r2 = parseOptionalFormInt(referredIdInput);
    return {
      page: targetPage,
      limit: 20,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      referrerUserId: r1 !== undefined && r1 > 0 ? r1 : undefined,
      referredUserId: r2 !== undefined && r2 > 0 ? r2 : undefined,
      referralCode: trimToUndefined(referralCode),
      search: trimToUndefined(search),
    };
  };

  useEffect(() => {
    const r1 = parseOptionalFormInt(debouncedReferrerIdInput);
    const r2 = parseOptionalFormInt(debouncedReferredIdInput);
    void dispatch(
      fetchAdminReferrals({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        referrerUserId: r1 !== undefined && r1 > 0 ? r1 : undefined,
        referredUserId: r2 !== undefined && r2 > 0 ? r2 : undefined,
        referralCode: trimToUndefined(debouncedReferralCode),
        search: trimToUndefined(debouncedSearch),
      }),
    );
  }, [
    debouncedReferralCode,
    debouncedReferredIdInput,
    debouncedReferrerIdInput,
    debouncedSearch,
    dispatch,
    page,
    statusFilter,
  ]);

  const hasActiveFilter =
    search.trim().length > 0 ||
    referralCode.trim().length > 0 ||
    referrerIdInput.trim().length > 0 ||
    referredIdInput.trim().length > 0 ||
    statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearch('');
    setReferralCode('');
    setReferrerIdInput('');
    setReferredIdInput('');
    setStatusFilter('ALL');
    setPage(1);
  };

  const columns: AdminTableColumn<AdminReferralListItemDto>[] = [
    {
      key: 'referrer',
      header: 'Người giới thiệu',
      className: 'min-w-44',
      render: (item) => (
        <AdminEnrichedUserCell userId={item.referrerUserId} user={item.referrerUser} />
      ),
    },
    {
      key: 'referred',
      header: 'Người được mời',
      className: 'min-w-44',
      render: (item) => (
        <AdminEnrichedUserCell userId={item.referredUserId} user={item.referredUser} />
      ),
    },
    {
      key: 'referralCode',
      header: 'Mã giới thiệu',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div>
          <div className="font-mono text-xs font-semibold text-gm-primary">{item.referralCode}</div>
          <div className="text-xs text-gm-ink-muted">
            {labels.formatReferralStage(item.rewardStage)}
          </div>
        </div>
      ),
    },
    {
      key: 'coins',
      header: 'Xu thưởng (mời / được mời)',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="font-mono text-xs font-semibold text-gm-ink tabular-nums">
          +{item.referrerCoinsRewarded} / +{item.refereeCoinsRewarded}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (item) => (
        <Badge variant={resolveReferralBadgeVariant(item.status)}>
          {labels.formatReferralStatus(item.status)}
        </Badge>
      ),
    },
    {
      key: 'updatedAt',
      header: 'Cập nhật',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="text-xs text-gm-ink-muted">
          {formatDateTimeVi(item.rewardedAt ?? item.createdAt)}
        </span>
      ),
    },
  ];

  const { summary } = refState;
  const isSummaryLoading = refState.status === 'loading' && summary.totalRecords === 0;
  const totalRewardedCoins = summary.totalReferrerCoinsRewarded + summary.totalRefereeCoinsRewarded;

  return (
    <AdminBillingShell title="Theo dõi giới thiệu bạn bè">
      {refState.error && (
        <InlineAlert
          variant="error"
          title="Không thể tải dữ liệu giới thiệu"
          message={refState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminReferrals(buildQuery()));
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      <AdminStatGrid columns={4}>
        <AdminStatCard
          label="Tổng lượt giới thiệu"
          value={summary.totalRecords.toLocaleString('vi-VN')}
          tone="neutral"
          isLoading={isSummaryLoading}
        />
        <AdminStatCard
          label="Đã cộng thưởng"
          value={summary.rewardedCount.toLocaleString('vi-VN')}
          hint={
            summary.policyBlockedCount > 0
              ? `Chặn theo chính sách: ${summary.policyBlockedCount.toLocaleString('vi-VN')}`
              : undefined
          }
          tone="success"
          isLoading={isSummaryLoading}
        />
        <AdminStatCard
          label="Chờ đủ điều kiện"
          value={summary.pendingEligibilityCount.toLocaleString('vi-VN')}
          tone="warning"
          isLoading={isSummaryLoading}
        />
        <AdminStatCard
          label="Tổng xu đã thưởng"
          value={totalRewardedCoins.toLocaleString('vi-VN')}
          hint={`Người mời: +${summary.totalReferrerCoinsRewarded.toLocaleString('vi-VN')} · Được mời: +${summary.totalRefereeCoinsRewarded.toLocaleString('vi-VN')}`}
          tone="primary"
          isLoading={isSummaryLoading}
        />
      </AdminStatGrid>

      <AdminDataCard
        toolbar={
          <AdminToolbar>
            <AdminSearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Tìm theo mã giới thiệu, thư điện tử hoặc họ tên..."
              ariaLabel="Tìm kiếm giới thiệu bạn bè"
            />
            <input
              type="text"
              aria-label="Mã giới thiệu"
              value={referralCode}
              onChange={(e) => {
                setPage(1);
                setReferralCode(e.target.value);
              }}
              placeholder="Mã giới thiệu"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />
            <input
              type="number"
              min={1}
              aria-label="Mã người giới thiệu"
              value={referrerIdInput}
              onChange={(e) => {
                setPage(1);
                setReferrerIdInput(e.target.value);
              }}
              placeholder="Mã người mời"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />
            <input
              type="number"
              min={1}
              aria-label="Mã người được mời"
              value={referredIdInput}
              onChange={(e) => {
                setPage(1);
                setReferredIdInput(e.target.value);
              }}
              placeholder="Mã được mời"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />
            <Select
              label="Trạng thái"
              ariaLabel="Mọi trạng thái"
              value={statusFilter}
              options={REFERRAL_STATUS_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setStatusFilter(value);
              }}
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={refState.meta.page}
            hasNext={refState.meta.hasNext}
            total={refState.meta.total}
            totalPages={refState.meta.totalPages}
            pageSize={refState.meta.limit}
            itemCount={refState.items.length}
            isLoading={refState.status === 'loading'}
            onPageChange={setPage}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={refState.items}
          getRowKey={(item) => item.id}
          isLoading={refState.status === 'loading'}
          emptyTitle="Chưa có dữ liệu giới thiệu"
          emptyDescription="Chưa có bản ghi giới thiệu bạn bè nào khớp điều kiện lọc."
          emptyActionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
          onEmptyAction={hasActiveFilter ? handleResetFilters : undefined}
        />
      </AdminDataCard>
    </AdminBillingShell>
  );
};
