'use client';

/**
 * MỤC 8 — Màn hình Duyệt yêu cầu rút tiền User (`/admin/withdrawals`):
 * - Lọc theo `status` (`WithdrawalStatus`), `userId`, `search`.
 * - Hiển thị số xu rút, `netVnd`, trạng thái khóa xu (`coinLocked`), tài khoản ngân hàng đã che (`maskedAccount`),
 *   mã đối soát payOS (`payoutTransaction`) và chi tiết `timeline`.
 * - Với đơn `PENDING`: cho phép Duyệt chi trả tự động (`POST /admin/withdrawals/:id/approve`)
 *   hoặc Từ chối hoàn xu (`POST /admin/withdrawals/:id/reject`).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge, CoinBadge, EmptyState, IconButton, SearchInput, Toast } from '@/components/ui';
import {
  approveAdminWithdrawal,
  clearAdminLastReviewedWithdrawal,
  clearAdminListErrors,
  clearAdminManualTransferInfo,
  clearAdminModuleErrors,
  clearSelectedAdminWithdrawal,
  confirmAdminManualWithdrawalTransfer,
  fetchAdminWithdrawalDetail,
  fetchAdminWithdrawalManualTransferInfo,
  fetchAdminWithdrawals,
  rejectAdminWithdrawal,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminApproveWithdrawalInput,
  AdminConfirmManualTransferInput,
  AdminRejectWithdrawalInput,
  AdminWithdrawalItemDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type { WithdrawalStatus } from '@/features/wallet/types/withdrawal.types';
import { resolveEffectiveWithdrawalPayoutMethod } from '@/features/wallet/utils/withdrawalTimelineVi';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { AdminManualTransferModal } from './AdminManualTransferModal';
import {
  AdminApproveWithdrawalModal,
  AdminRejectWithdrawalModal,
  AdminWithdrawalDetailModal,
} from './AdminWithdrawalModals';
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

/**
 * Maps `WithdrawalStatus` to a `Badge` variant.
 *
 * @param status - Withdrawal order status.
 * @returns Matching `Badge` variant.
 */
const resolveWithdrawalBadge = (status: WithdrawalStatus) => {
  if (status === 'PAID') {
    return 'success';
  }
  if (status === 'PENDING' || status === 'APPROVED' || status === 'PROCESSING_PAYOUT') {
    return 'warning';
  }
  if (status === 'REJECTED' || status === 'AUTO_REJECTED' || status === 'FAILED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Narrows a `<select>` string value into a valid `WithdrawalStatus` or `'ALL'`.
 *
 * @param raw - Selected option string.
 * @returns Valid filter value.
 */
const parseWithdrawalStatusFilter = (raw: string): 'ALL' | WithdrawalStatus => {
  if (
    raw === 'PENDING' ||
    raw === 'APPROVED' ||
    raw === 'REJECTED' ||
    raw === 'AUTO_REJECTED' ||
    raw === 'PROCESSING_PAYOUT' ||
    raw === 'PAID' ||
    raw === 'FAILED' ||
    raw === 'CANCELLED'
  ) {
    return raw;
  }
  return 'ALL';
};

/**
 * Resolves the effective payout method and display badge label for an Admin withdrawal row.
 *
 * @param item - Withdrawal order DTO.
 * @param autoLabel - Localized auto payOS label.
 * @param manualLabel - Localized manual transfer label.
 * @returns Resolved payout method and optional display badge text.
 */
const resolveRowPayoutMethodBadge = (
  item: AdminWithdrawalItemDto,
  autoLabel: string,
  manualLabel: string,
) => {
  const effectiveMethod = resolveEffectiveWithdrawalPayoutMethod({
    payoutMethod: item.payoutMethod,
    provider: item.payoutTransaction?.provider,
    timeline: item.timeline,
  });
  let badgeLabel: string | null = item.payoutMethodLabel ?? null;
  if (!badgeLabel && effectiveMethod === 'MANUAL') {
    badgeLabel = manualLabel;
  } else if (!badgeLabel && effectiveMethod === 'AUTO') {
    badgeLabel = autoLabel;
  }
  return { effectiveMethod, badgeLabel };
};

const MANUAL_TRANSFER_ELIGIBLE_STATUSES = new Set<WithdrawalStatus>([
  'PENDING',
  'APPROVED',
  'PROCESSING_PAYOUT',
]);

/**
 * Extracts derived display strings and capability flags for an Admin withdrawal table row.
 *
 * @param item - Withdrawal order DTO.
 * @returns Derived bank label, masked account, transfer reference, and eligibility flag.
 */
const resolveWithdrawalRowDisplay = (item: AdminWithdrawalItemDto) => {
  const snap = item.bankAccountSnapshot;
  return {
    canManualTransfer: MANUAL_TRANSFER_ELIGIBLE_STATUSES.has(item.status),
    transferRef: item.payoutTransaction?.bankTransferReference ?? item.bankTransferReference,
    bankLabel: snap?.bankName ?? snap?.bankBIN ?? snap?.bankBin ?? '—',
    maskedAccount: snap?.maskedAccount ?? '—',
  };
};

/**
 * Renders a single Admin withdrawal review table row with enriched user identity,
 * payout method badge, and action buttons (View, Manual Transfer, Approve, Reject).
 *
 * @param props - Withdrawal item, status label formatter, and row action handlers.
 * @returns Standardized withdrawal table row.
 */
const AdminWithdrawalTableRow = (props: {
  item: AdminWithdrawalItemDto;
  statusLabel: string;
  onViewDetail: (id: string) => void;
  onOpenManualTransfer: (order: AdminWithdrawalItemDto) => void;
  onOpenApprove: (order: AdminWithdrawalItemDto) => void;
  onOpenReject: (order: AdminWithdrawalItemDto) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const payoutBadge = resolveRowPayoutMethodBadge(
    props.item,
    t('wd_payout_method_auto'),
    t('wd_payout_method_manual'),
  );
  const display = resolveWithdrawalRowDisplay(props.item);

  return (
    <tr className="hover:bg-[#F7F5F0]/60">
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
        <div className="font-mono text-xs font-extrabold text-[#1C1F26]">
          {props.item.withdrawalId}
        </div>
        <div className="text-[11px] text-[#5B6170]">{formatDateTimeVi(props.item.createdAt)}</div>
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44`}>
        <AdminEnrichedUserCell
          userId={props.item.userId}
          user={props.item.user}
          userFullName={props.item.userFullName}
          userEmail={props.item.userEmail}
        />
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <CoinBadge amount={props.item.coinAmount} size="sm" />
          {props.item.coinLocked && <Badge variant="warning">{t('wd_badge_coin_locked')}</Badge>}
          {props.item.status === 'FAILED' && !props.item.coinLocked && (
            <Badge variant="success">{t('wd_badge_coin_refunded')}</Badge>
          )}
        </div>
      </td>
      <td
        className={`${ADMIN_TABLE_TD_CLASS} text-right font-extrabold whitespace-nowrap text-[#0E7C6B]`}
      >
        {formatCurrencyVnd(props.item.netVnd)}
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44 text-xs`}>
        <div className="font-bold text-[#1C1F26]">{display.bankLabel}</div>
        <div className="font-mono text-[11px] text-[#5B6170]">{display.maskedAccount}</div>
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
        <div className="flex flex-wrap items-center gap-1">
          <Badge variant={resolveWithdrawalBadge(props.item.status)}>{props.statusLabel}</Badge>
          {payoutBadge.badgeLabel && (
            <Badge variant={payoutBadge.effectiveMethod === 'MANUAL' ? 'primary' : 'neutral'}>
              {payoutBadge.badgeLabel}
            </Badge>
          )}
        </div>
        {display.transferRef && (
          <div className="mt-1 font-mono text-[10px] text-[#5B6170]">
            {t('wd_payout_ref_prefix')}: {display.transferRef}
          </div>
        )}
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`} aria-label={t('common_actions')}>
        <div className="flex flex-nowrap items-center justify-end gap-1.5">
          <IconButton
            icon="eye"
            variant="neutral"
            label={t('common_view_detail')}
            onClick={() => {
              props.onViewDetail(props.item.id);
            }}
          />

          {display.canManualTransfer && (
            <IconButton
              icon="wallet"
              variant="primary"
              label={t('wd_manual_transfer_btn')}
              onClick={() => {
                props.onOpenManualTransfer(props.item);
              }}
            />
          )}

          {props.item.status === 'PENDING' && (
            <>
              <IconButton
                icon="check"
                variant="success"
                label={t('wd_approve_btn')}
                onClick={() => {
                  props.onOpenApprove(props.item);
                }}
              />
              <IconButton
                icon="x"
                variant="danger"
                label={t('wd_reject_btn')}
                onClick={() => {
                  props.onOpenReject(props.item);
                }}
              />
            </>
          )}
        </div>
      </td>
    </tr>
  );
};

/**
 * Renders the Admin Withdrawal Review Queue screen (`/admin/withdrawals`).
 *
 * @returns Withdrawal orders table and review modals.
 */
export const AdminWithdrawalsReviewView = () => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const wdState = useAppSelector((state) => state.adminBilling.withdrawals);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [userIdInput, setUserIdInput] = useState('');
  const debouncedUserIdInput = useDebouncedValue(userIdInput, 300);
  const [statusFilter, setStatusFilter] = useState<'ALL' | WithdrawalStatus>('ALL');

  const [approvingOrder, setApprovingOrder] = useState<AdminWithdrawalItemDto | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<AdminWithdrawalItemDto | null>(null);
  const [manualTransferOrder, setManualTransferOrder] = useState<AdminWithdrawalItemDto | null>(
    null,
  );

  useEffect(() => {
    const uid = parseOptionalFormInt(debouncedUserIdInput);
    void dispatch(
      fetchAdminWithdrawals({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        userId: uid !== undefined && uid > 0 ? uid : undefined,
        search: trimToUndefined(debouncedSearch),
      }),
    );
  }, [debouncedSearch, debouncedUserIdInput, dispatch, page, statusFilter]);

  const handleConfirmApprove = async (input: AdminApproveWithdrawalInput) => {
    const res = await dispatch(approveAdminWithdrawal(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setApprovingOrder(null);
    }
  };

  const handleConfirmReject = async (input: AdminRejectWithdrawalInput) => {
    const res = await dispatch(rejectAdminWithdrawal(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setRejectingOrder(null);
    }
  };

  const handleOpenManualTransfer = (order: AdminWithdrawalItemDto) => {
    dispatch(clearAdminModuleErrors());
    dispatch(clearAdminManualTransferInfo());
    setManualTransferOrder(order);
    void dispatch(fetchAdminWithdrawalManualTransferInfo(order.id));
  };

  const handleConfirmManualTransfer = async (input: AdminConfirmManualTransferInput) => {
    const res = await dispatch(confirmAdminManualWithdrawalTransfer(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setManualTransferOrder(null);
      dispatch(clearAdminManualTransferInfo());
    }
  };

  return (
    <AdminBillingShell title={t('wd_page_title')}>
      <Toast
        isOpen={Boolean(wdState.lastReviewedOrder)}
        variant={wdState.lastReviewedOrder?.status === 'PAID' ? 'success' : 'info'}
        title={
          wdState.lastReviewedOrder
            ? t('wd_review_done_title', {
                status: labels.formatWithdrawalStatus(wdState.lastReviewedOrder.status),
              })
            : undefined
        }
        message={
          wdState.lastReviewedOrder
            ? t('wd_review_done_desc', {
                id: wdState.lastReviewedOrder.withdrawalId,
                status: labels.formatWithdrawalStatus(wdState.lastReviewedOrder.status),
              })
            : ''
        }
        onClose={() => {
          dispatch(clearAdminLastReviewedWithdrawal());
        }}
      />

      <Toast
        isOpen={Boolean(wdState.error)}
        variant="error"
        title={t('common_error_title')}
        message={wdState.error ?? ''}
        actionLabel={t('common_retry')}
        onActionClick={() => {
          void dispatch(fetchAdminWithdrawals({ page, limit: 20 }));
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
                placeholder={t('wd_search_placeholder')}
                className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                onSubmit={() => {
                  const uid = parseOptionalFormInt(userIdInput);
                  setPage(1);
                  void dispatch(
                    fetchAdminWithdrawals({
                      page: 1,
                      limit: 20,
                      status: statusFilter === 'ALL' ? undefined : statusFilter,
                      userId: uid !== undefined && uid > 0 ? uid : undefined,
                      search: trimToUndefined(search),
                    }),
                  );
                }}
              />
            </div>

            <div className={ADMIN_FILTER_GROUP_CLASS}>
              <input
                type="number"
                min={1}
                aria-label={t('common_filter_user_id')}
                value={userIdInput}
                onChange={(e) => {
                  setPage(1);
                  setUserIdInput(e.target.value);
                }}
                placeholder={t('common_filter_user_id')}
                className={`${ADMIN_FILTER_INPUT_CLASS} sm:min-w-[180px]`}
              />

              <select
                aria-label={t('wd_filter_status_all')}
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(parseWithdrawalStatusFilter(e.target.value));
                }}
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">{t('wd_filter_status_all')}</option>
                <option value="PENDING">{t('wd_status_pending')}</option>
                <option value="PROCESSING_PAYOUT">{t('wd_status_processing_payout')}</option>
                <option value="PAID">{t('wd_status_paid')}</option>
                <option value="REJECTED">{t('wd_status_rejected')}</option>
                <option value="AUTO_REJECTED">{t('wd_status_auto_rejected')}</option>
                <option value="FAILED">{t('status_failed')}</option>
                <option value="CANCELLED">{t('status_cancelled')}</option>
              </select>
            </div>
          </div>
        }
        footer={
          <AdminPaginationBar
            meta={wdState.meta}
            isLoading={wdState.status === 'loading'}
            onPageChange={(nextPage) => {
              setPage(nextPage);
            }}
          />
        }
      >
        {wdState.status !== 'loading' && wdState.items.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('wd_empty_title')}
              description={t('wd_empty_desc')}
            />
          </AdminTableStateBox>
        )}

        {wdState.items.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wd_col_order')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_user')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wd_col_coins')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('conv_sim_net')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wd_col_beneficiary')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_status')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('common_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {wdState.items.map((item) => (
                  <AdminWithdrawalTableRow
                    key={item.id}
                    item={item}
                    statusLabel={labels.formatWithdrawalStatus(item.status)}
                    onViewDetail={(id) => {
                      void dispatch(fetchAdminWithdrawalDetail(id));
                    }}
                    onOpenManualTransfer={handleOpenManualTransfer}
                    onOpenApprove={(order) => {
                      dispatch(clearAdminModuleErrors());
                      setApprovingOrder(order);
                    }}
                    onOpenReject={(order) => {
                      dispatch(clearAdminModuleErrors());
                      setRejectingOrder(order);
                    }}
                  />
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </AdminDataCard>

      <AdminApproveWithdrawalModal
        order={approvingOrder}
        isSubmitting={wdState.reviewStatus === 'loading'}
        reviewError={wdState.reviewError}
        reviewErrorCode={wdState.reviewErrorCode}
        onClose={() => {
          setApprovingOrder(null);
        }}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onConfirmApprove={(input) => {
          void handleConfirmApprove(input);
        }}
      />

      <AdminRejectWithdrawalModal
        order={rejectingOrder}
        isSubmitting={wdState.reviewStatus === 'loading'}
        reviewError={wdState.reviewError}
        onClose={() => {
          setRejectingOrder(null);
        }}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onConfirmReject={(input) => {
          void handleConfirmReject(input);
        }}
      />

      {manualTransferOrder && (
        <AdminManualTransferModal
          key={manualTransferOrder.id}
          order={manualTransferOrder}
          manualInfo={wdState.manualTransferInfo}
          isLoadingInfo={wdState.manualTransferInfoStatus === 'loading'}
          infoError={wdState.manualTransferInfoError}
          isSubmitting={wdState.reviewStatus === 'loading'}
          submitError={wdState.reviewError}
          onClose={() => {
            setManualTransferOrder(null);
            dispatch(clearAdminManualTransferInfo());
          }}
          onRetryLoadInfo={(withdrawalId) => {
            void dispatch(fetchAdminWithdrawalManualTransferInfo(withdrawalId));
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onConfirmManualTransfer={(input) => {
            void handleConfirmManualTransfer(input);
          }}
        />
      )}

      <AdminWithdrawalDetailModal
        order={wdState.selectedDetail}
        onClose={() => {
          dispatch(clearSelectedAdminWithdrawal());
        }}
      />
    </AdminBillingShell>
  );
};
