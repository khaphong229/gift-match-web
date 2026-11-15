'use client';

/**
 * MỤC 10 — Màn hình Theo dõi giới thiệu bạn bè (`/admin/referrals` — Read-Only):
 * - Hiển thị 6 thẻ thống kê tổng quan (`summary`).
 * - Bảng đối soát lời mời với thông tin `referrerUser` & `referredUser` đã làm giàu từ `SVC-1` (fallback `#userId`).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge, CoinBadge, EmptyState, InlineAlert, SearchInput } from '@/components/ui';
import { fetchAdminReferrals } from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminReferralEnrichedUserDto,
  AdminReferralsQueryParams,
  AdminReferralSummaryDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';

type ReferralStatusFilter = 'ALL' | NonNullable<AdminReferralsQueryParams['status']>;

/**
 * Renders an enriched user identity cell with safe `#userId` fallback.
 *
 * @param props - Numeric `userId` and optional enriched user profile from `SVC-1`.
 * @returns Compact user identity block.
 */
const EnrichedUserCell = (props: { userId: number; user: AdminReferralEnrichedUserDto }) => (
  <div>
    <div className="font-bold text-[#1C1F26]">
      {trimToNull(props.user?.fullName) ?? `#${props.userId}`}
    </div>
    <div className="font-mono text-[11px] text-[#5B6170]">
      {`#${props.userId}${props.user?.email ? ` · ${props.user.email}` : ''}`}
    </div>
  </div>
);

/**
 * Renders the 6 Referral Summary KPI cards.
 *
 * @param props - Aggregated referral summary DTO.
 * @returns 6-column KPI grid.
 */
const ReferralSummaryKpiGrid = (props: { summary: AdminReferralSummaryDto }) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('referrals_kpi_total')}</p>
        <p className="mt-1 text-xl font-black text-[#1C1F26]">{props.summary.totalRecords}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('referrals_kpi_rewarded')}</p>
        <p className="mt-1 text-xl font-black text-[#0E7C6B]">{props.summary.rewardedCount}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('referrals_kpi_pending')}</p>
        <p className="mt-1 text-xl font-black text-[#B36B00]">
          {props.summary.pendingEligibilityCount}
        </p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('referrals_kpi_blocked')}</p>
        <p className="mt-1 text-xl font-black text-[#C2321F]">{props.summary.policyBlockedCount}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('referrals_kpi_referrer_coins')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.summary.totalReferrerCoinsRewarded} size="sm" />
        </div>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('referrals_kpi_referee_coins')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.summary.totalRefereeCoinsRewarded} size="sm" />
        </div>
      </div>
    </div>
  );
};

/**
 * Renders the Read-Only Admin Referral Tracking screen (`/admin/referrals`).
 *
 * @returns Referral KPI summary cards and paginated referral table.
 */
export const AdminReferralsView = () => {
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const refState = useAppSelector((state) => state.adminBilling.referrals);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [referrerIdInput, setReferrerIdInput] = useState('');
  const [referredIdInput, setReferredIdInput] = useState('');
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
    const r1 = parseOptionalFormInt(referrerIdInput);
    const r2 = parseOptionalFormInt(referredIdInput);
    void dispatch(
      fetchAdminReferrals({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        referrerUserId: r1 !== undefined && r1 > 0 ? r1 : undefined,
        referredUserId: r2 !== undefined && r2 > 0 ? r2 : undefined,
      }),
    );
  }, [dispatch, page, referredIdInput, referrerIdInput, statusFilter]);

  return (
    <AdminBillingShell title={t('referrals_page_title')} subtitle={t('referrals_page_subtitle')}>
      <ReferralSummaryKpiGrid summary={refState.summary} />

      {refState.error && (
        <InlineAlert
          variant="error"
          title={t('common_error_title')}
          message={refState.error}
          actionLabel={t('common_retry')}
          onActionClick={() => {
            void dispatch(fetchAdminReferrals(buildQuery()));
          }}
        />
      )}

      <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            placeholder={t('referrals_search_placeholder')}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            onSubmit={() => {
              setPage(1);
              void dispatch(fetchAdminReferrals(buildQuery(1)));
            }}
          />

          <input
            type="text"
            aria-label={t('referrals_filter_code')}
            value={referralCode}
            onChange={(e) => {
              setReferralCode(e.target.value);
            }}
            placeholder={t('referrals_filter_code')}
            className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
          />

          <input
            type="number"
            min={1}
            aria-label={t('referrals_filter_referrer_id')}
            value={referrerIdInput}
            onChange={(e) => {
              setPage(1);
              setReferrerIdInput(e.target.value);
            }}
            placeholder={t('referrals_filter_referrer_id')}
            className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
          />

          <input
            type="number"
            min={1}
            aria-label={t('referrals_filter_referred_id')}
            value={referredIdInput}
            onChange={(e) => {
              setPage(1);
              setReferredIdInput(e.target.value);
            }}
            placeholder={t('referrals_filter_referred_id')}
            className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
          />

          <select
            aria-label={t('vouchers_filter_status_all')}
            value={statusFilter}
            onChange={(e) => {
              const v = e.target.value;
              setPage(1);
              if (
                v === 'PENDING_ELIGIBILITY' ||
                v === 'REWARDED' ||
                v === 'POLICY_BLOCKED' ||
                v === 'EXPIRED'
              ) {
                setStatusFilter(v);
              } else {
                setStatusFilter('ALL');
              }
            }}
            className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
          >
            <option value="ALL">{t('vouchers_filter_status_all')}</option>
            <option value="REWARDED">REWARDED</option>
            <option value="PENDING_ELIGIBILITY">PENDING_ELIGIBILITY</option>
            <option value="POLICY_BLOCKED">POLICY_BLOCKED</option>
            <option value="EXPIRED">EXPIRED</option>
          </select>
        </div>

        {refState.status !== 'loading' && refState.items.length === 0 && (
          <EmptyState
            mascotVariant="empty"
            mascotSize={90}
            title={t('referrals_empty_title')}
            description={t('referrals_empty_desc')}
          />
        )}

        {refState.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                  <th className="px-2.5 py-3">{t('referrals_col_referrer')}</th>
                  <th className="px-2.5 py-3">{t('referrals_col_referred')}</th>
                  <th className="px-2.5 py-3">{t('referrals_filter_code')}</th>
                  <th className="px-2.5 py-3">{t('referrals_col_rewards')}</th>
                  <th className="px-2.5 py-3">{t('common_status')}</th>
                  <th className="px-2.5 py-3">{t('common_updated_at')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {refState.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F5F0]/60">
                    <td className="px-2.5 py-3.5 text-xs">
                      <EnrichedUserCell userId={item.referrerUserId} user={item.referrerUser} />
                    </td>
                    <td className="px-2.5 py-3.5 text-xs">
                      <EnrichedUserCell userId={item.referredUserId} user={item.referredUser} />
                    </td>
                    <td className="px-2.5 py-3.5">
                      <div className="font-mono text-xs font-extrabold text-[#0E7C6B]">
                        {item.referralCode}
                      </div>
                      <div className="text-[11px] text-[#5B6170]">{item.rewardStage}</div>
                    </td>
                    <td className="px-2.5 py-3.5 text-xs font-bold text-[#1C1F26]">
                      +{item.referrerCoinsRewarded} / +{item.refereeCoinsRewarded}
                    </td>
                    <td className="px-2.5 py-3.5">
                      <Badge variant={item.status === 'REWARDED' ? 'success' : 'neutral'}>
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-2.5 py-3.5 text-xs text-[#5B6170]">
                      {formatDateTimeVi(item.rewardedAt ?? item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPaginationBar
          meta={refState.meta}
          isLoading={refState.status === 'loading'}
          onPageChange={(nextPage) => {
            setPage(nextPage);
          }}
        />
      </div>
    </AdminBillingShell>
  );
};
