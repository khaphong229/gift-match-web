'use client';

/**
 * MỤC 10 — Màn hình Theo dõi giới thiệu bạn bè (`/admin/referrals` — Read-Only):
 * - Bảng đối soát lời mời với thông tin `referrerUser` & `referredUser` đã làm giàu từ `SVC-1` (fallback `#userId`).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge, EmptyState, SearchInput, Toast } from '@/components/ui';
import {
  clearAdminListErrors,
  fetchAdminReferrals,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminReferralsQueryParams } from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_GROUP_CLASS,
  ADMIN_FILTER_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_WRAP_CLASS,
  ADMIN_FILTER_SELECT_CLASS,
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminDataCard,
  AdminEnrichedUserCell,
  AdminTableScroll,
  AdminTableStateBox,
} from './shared/AdminTableLayout';

type ReferralStatusFilter = 'ALL' | NonNullable<AdminReferralsQueryParams['status']>;

/**
 * Renders the Read-Only Admin Referral Tracking screen (`/admin/referrals`).
 *
 * @returns Paginated referral table.
 */
export const AdminReferralsView = () => {
  const t = useTranslations('AdminBilling');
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

  return (
    <AdminBillingShell title={t('referrals_page_title')}>
      <Toast
        isOpen={Boolean(refState.error)}
        variant="error"
        title={t('common_error_title')}
        message={refState.error ?? ''}
        actionLabel={t('common_retry')}
        onActionClick={() => {
          void dispatch(fetchAdminReferrals(buildQuery()));
        }}
        onClose={() => {
          dispatch(clearAdminListErrors());
        }}
      />

      <AdminDataCard
        toolbar={
          <div className={ADMIN_FILTER_BAR_CLASS}>
            <div className={ADMIN_FILTER_SEARCH_WRAP_CLASS}>
              <SearchInput
                value={search}
                placeholder={t('referrals_search_placeholder')}
                className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                onSubmit={() => {
                  setPage(1);
                  void dispatch(fetchAdminReferrals(buildQuery(1)));
                }}
              />
            </div>

            <div className={ADMIN_FILTER_GROUP_CLASS}>
              <input
                type="text"
                aria-label={t('referrals_filter_code')}
                value={referralCode}
                onChange={(e) => {
                  setPage(1);
                  setReferralCode(e.target.value);
                }}
                placeholder={t('referrals_filter_code')}
                className={ADMIN_FILTER_INPUT_CLASS}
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
                className={ADMIN_FILTER_INPUT_CLASS}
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
                className={ADMIN_FILTER_INPUT_CLASS}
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
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">{t('vouchers_filter_status_all')}</option>
                <option value="REWARDED">{t('referrals_status_rewarded')}</option>
                <option value="PENDING_ELIGIBILITY">{t('referrals_status_pending')}</option>
                <option value="POLICY_BLOCKED">{t('referrals_status_blocked')}</option>
                <option value="EXPIRED">{t('status_expired')}</option>
              </select>
            </div>
          </div>
        }
        footer={
          <AdminPaginationBar
            meta={refState.meta}
            isLoading={refState.status === 'loading'}
            onPageChange={(nextPage) => {
              setPage(nextPage);
            }}
          />
        }
      >
        {refState.status !== 'loading' && refState.items.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('referrals_empty_title')}
              description={t('referrals_empty_desc')}
            />
          </AdminTableStateBox>
        )}

        {refState.items.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('referrals_col_referrer')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('referrals_col_referred')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('referrals_filter_code')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('referrals_col_rewards')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_status')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_updated_at')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {refState.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F5F0]/60">
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44 text-xs`}>
                      <AdminEnrichedUserCell
                        userId={item.referrerUserId}
                        user={item.referrerUser}
                      />
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44 text-xs`}>
                      <AdminEnrichedUserCell
                        userId={item.referredUserId}
                        user={item.referredUser}
                      />
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="font-mono text-xs font-extrabold text-[#0E7C6B]">
                        {item.referralCode}
                      </div>
                      <div className="text-[11px] text-[#5B6170]">
                        {labels.formatReferralStage(item.rewardStage)}
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#1C1F26]`}
                    >
                      +{item.referrerCoinsRewarded} / +{item.refereeCoinsRewarded}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <Badge variant={item.status === 'REWARDED' ? 'success' : 'neutral'}>
                        {labels.formatReferralStatus(item.status)}
                      </Badge>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-xs whitespace-nowrap text-[#5B6170]`}
                    >
                      {formatDateTimeVi(item.rewardedAt ?? item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </AdminDataCard>
    </AdminBillingShell>
  );
};
