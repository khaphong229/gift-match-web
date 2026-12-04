'use client';

/**
 * MỤC 8 — Màn hình Duyệt yêu cầu rút tiền User (`/admin/withdrawals`):
 * - Lọc theo `status` (`WithdrawalStatus`), `userId`, `search`.
 * - Hiển thị số xu rút, `netVnd`, trạng thái khóa xu (`coinLocked`), tài khoản ngân hàng đã che (`maskedAccount`),
 *   mã đối soát payOS (`payoutTransaction`) và chi tiết `timeline`.
 * - Với đơn `PENDING`: cho phép Duyệt chi trả tự động (`POST /admin/withdrawals/:id/approve`)
 *   hoặc Từ chối hoàn xu (`POST /admin/withdrawals/:id/reject`).
 */

import { useEffect, useState } from 'react';
import { Badge, CoinBadge, EmptyState, IconButton, SearchInput, Toast } from '@/components/ui';
import {
  approveAdminWithdrawal,
  clearAdminLastReviewedWithdrawal,
  clearAdminListErrors,
  clearAdminModuleErrors,
  clearSelectedAdminWithdrawal,
  fetchAdminWithdrawalDetail,
  fetchAdminWithdrawals,
  rejectAdminWithdrawal,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminApproveWithdrawalInput,
  AdminRejectWithdrawalInput,
  AdminWithdrawalItemDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type { WithdrawalStatus } from '@/features/wallet/types/withdrawal.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import {
  AdminApproveWithdrawalModal,
  AdminRejectWithdrawalModal,
  AdminWithdrawalDetailModal,
} from './AdminWithdrawalModals';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_WRAP_CLASS,
  ADMIN_FILTER_SELECT_CLASS,
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminDataCard,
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
 * Renders the Admin Withdrawal Review Queue screen (`/admin/withdrawals`).
 *
 * @returns Withdrawal orders table and review modals.
 */
export const AdminWithdrawalsReviewView = () => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const wdState = useAppSelector((state) => state.adminBilling.withdrawals);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [userIdInput, setUserIdInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | WithdrawalStatus>('ALL');

  const [approvingOrder, setApprovingOrder] = useState<AdminWithdrawalItemDto | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<AdminWithdrawalItemDto | null>(null);

  useEffect(() => {
    const uid = parseOptionalFormInt(userIdInput);
    void dispatch(
      fetchAdminWithdrawals({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        userId: uid !== undefined && uid > 0 ? uid : undefined,
      }),
    );
  }, [dispatch, page, statusFilter, userIdInput]);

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

  return (
    <AdminBillingShell title="Duyệt yêu cầu rút tiền người dùng">
      <Toast
        isOpen={Boolean(wdState.lastReviewedOrder)}
        variant={wdState.lastReviewedOrder?.status === 'PAID' ? 'success' : 'info'}
        title={
          wdState.lastReviewedOrder
            ? `Đã cập nhật xét duyệt (${labels.formatWithdrawalStatus(wdState.lastReviewedOrder.status)})`
            : undefined
        }
        message={
          wdState.lastReviewedOrder
            ? `Đơn rút ${wdState.lastReviewedOrder.withdrawalId} đã chuyển sang trạng thái ${labels.formatWithdrawalStatus(wdState.lastReviewedOrder.status)}.`
            : ''
        }
        onClose={() => {
          dispatch(clearAdminLastReviewedWithdrawal());
        }}
      />

      <Toast
        isOpen={Boolean(wdState.error)}
        variant="error"
        title="Thao tác không thành công"
        message={wdState.error ?? ''}
        actionLabel="Tải lại"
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
                placeholder="Tìm theo mã đơn rút, mã báo giá hoặc tài khoản..."
                className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                onChange={(e) => {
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

            <input
              type="number"
              min={1}
              aria-label="Lọc theo mã người dùng"
              value={userIdInput}
              onChange={(e) => {
                setPage(1);
                setUserIdInput(e.target.value);
              }}
              placeholder="Lọc theo mã người dùng"
              className={ADMIN_FILTER_INPUT_CLASS}
            />

            <select
              aria-label="Mọi trạng thái đơn rút"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(parseWithdrawalStatusFilter(e.target.value));
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="ALL">Mọi trạng thái đơn rút</option>
              <option value="PENDING">Chờ duyệt</option>
              <option value="PROCESSING_PAYOUT">Đang chi trả</option>
              <option value="PAID">Đã chi trả</option>
              <option value="REJECTED">Đã từ chối</option>
              <option value="AUTO_REJECTED">Tự động từ chối</option>
              <option value="FAILED">Thất bại</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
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
              title="Chưa có yêu cầu rút tiền"
              description="Không có yêu cầu rút tiền nào khớp điều kiện lọc."
            />
          </AdminTableStateBox>
        )}

        {wdState.items.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>Mã đơn rút</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Người dùng</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Số xu rút</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>Thực nhận VND</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Tài khoản thụ hưởng</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Trạng thái</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA]">
                {wdState.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FCF9F2]/60">
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="font-mono text-xs font-extrabold text-[#23272D]">
                        {item.withdrawalId}
                      </div>
                      <div className="text-[11px] text-[#7D828A]">
                        {formatDateTimeVi(item.createdAt)}
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#23272D]`}
                    >
                      #{item.userId}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CoinBadge amount={item.coinAmount} size="sm" />
                        {item.coinLocked && <Badge variant="warning">Đang khóa xu</Badge>}
                        {item.status === 'FAILED' && !item.coinLocked && (
                          <Badge variant="success">Đã hoàn xu</Badge>
                        )}
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-right font-extrabold whitespace-nowrap text-[#EF6B5B] tabular-nums`}
                    >
                      {formatCurrencyVnd(item.netVnd)}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44 text-xs`}>
                      <div className="font-bold text-[#23272D]">
                        {item.bankAccountSnapshot?.bankName ??
                          item.bankAccountSnapshot?.bankBIN ??
                          item.bankAccountSnapshot?.bankBin ??
                          '—'}
                      </div>
                      <div className="font-mono text-[11px] text-[#7D828A]">
                        {item.bankAccountSnapshot?.maskedAccount ?? '—'}
                      </div>
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <Badge variant={resolveWithdrawalBadge(item.status)}>
                        {labels.formatWithdrawalStatus(item.status)}
                      </Badge>
                      {item.payoutTransaction?.bankTransferReference && (
                        <div className="mt-1 font-mono text-[10px] text-[#7D828A]">
                          Mã TC: {item.payoutTransaction.bankTransferReference}
                        </div>
                      )}
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                      aria-label="Thao tác"
                    >
                      <div className="flex flex-nowrap items-center justify-end gap-1.5">
                        <IconButton
                          icon="eye"
                          variant="neutral"
                          label="Chi tiết"
                          onClick={() => {
                            void dispatch(fetchAdminWithdrawalDetail(item.id));
                          }}
                        />

                        {item.status === 'PENDING' && (
                          <>
                            <IconButton
                              icon="check"
                              variant="success"
                              label="Duyệt chi"
                              onClick={() => {
                                dispatch(clearAdminModuleErrors());
                                setApprovingOrder(item);
                              }}
                            />
                            <IconButton
                              icon="x"
                              variant="danger"
                              label="Từ chối"
                              onClick={() => {
                                dispatch(clearAdminModuleErrors());
                                setRejectingOrder(item);
                              }}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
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

      <AdminWithdrawalDetailModal
        order={wdState.selectedDetail}
        onClose={() => {
          dispatch(clearSelectedAdminWithdrawal());
        }}
      />
    </AdminBillingShell>
  );
};
