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
import type { AdminTableColumn } from '@/components/admin';
import {
  ADMIN_INPUT_CLASS,
  AdminDataCard,
  AdminPagination,
  AdminSearchInput,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import type { SelectOption } from '@/components/ui';
import { Badge, CoinBadge, IconButton, InlineAlert, Select, toast } from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import { AdminEnrichedUserCell } from '@/features/admin-billing/components/shared/AdminEnrichedUserCell';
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
  AdminWithdrawalsQueryParams,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type { WithdrawalStatus } from '@/features/wallet/types/withdrawal.types';
import { resolveEffectiveWithdrawalPayoutMethod } from '@/features/wallet/utils/withdrawalTimelineVi';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { AdminManualTransferModal } from './AdminManualTransferModal';
import {
  AdminApproveWithdrawalModal,
  AdminRejectWithdrawalModal,
  AdminWithdrawalDetailModal,
} from './AdminWithdrawalModals';

type WithdrawalStatusFilterOption = 'ALL' | WithdrawalStatus;

const WITHDRAWAL_STATUS_OPTIONS: SelectOption<WithdrawalStatusFilterOption>[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'PROCESSING_PAYOUT', label: 'Đang chi trả' },
  { value: 'PAID', label: 'Đã chi trả' },
  { value: 'REJECTED', label: 'Đã từ chối' },
  { value: 'AUTO_REJECTED', label: 'Tự động từ chối' },
  { value: 'FAILED', label: 'Thất bại' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const MANUAL_TRANSFER_ELIGIBLE_STATUSES = new Set<WithdrawalStatus>([
  'PENDING',
  'APPROVED',
  'PROCESSING_PAYOUT',
]);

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
  const debouncedSearch = useDebouncedValue(search, 300);
  const [userIdInput, setUserIdInput] = useState('');
  const debouncedUserIdInput = useDebouncedValue(userIdInput, 300);
  const [statusFilter, setStatusFilter] = useState<WithdrawalStatusFilterOption>('ALL');

  const [approvingOrder, setApprovingOrder] = useState<AdminWithdrawalItemDto | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<AdminWithdrawalItemDto | null>(null);
  const [manualTransferOrder, setManualTransferOrder] = useState<AdminWithdrawalItemDto | null>(
    null,
  );

  const buildQuery = (targetPage = page): AdminWithdrawalsQueryParams => {
    const uid = parseOptionalFormInt(userIdInput);
    return {
      page: targetPage,
      limit: 20,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      userId: uid !== undefined && uid > 0 ? uid : undefined,
      search: trimToUndefined(search),
    };
  };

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

  useEffect(() => {
    const reviewed = wdState.lastReviewedOrder;
    if (!reviewed) {
      return;
    }
    const statusLabel = labels.formatWithdrawalStatus(reviewed.status);
    const title = `Đã cập nhật xét duyệt (${statusLabel})`;
    const message = `Đơn rút ${reviewed.withdrawalId} đã chuyển sang trạng thái ${statusLabel}.`;
    if (reviewed.status === 'PAID') {
      toast.success(title, { message });
    } else {
      toast.info(title, { message });
    }
    dispatch(clearAdminLastReviewedWithdrawal());
  }, [dispatch, labels, wdState.lastReviewedOrder]);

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

  const hasActiveFilter =
    search.trim().length > 0 || userIdInput.trim().length > 0 || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearch('');
    setUserIdInput('');
    setStatusFilter('ALL');
    setPage(1);
  };

  const columns: AdminTableColumn<AdminWithdrawalItemDto>[] = [
    {
      key: 'withdrawalId',
      header: 'Mã đơn rút',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div>
          <div className="font-mono text-xs font-semibold text-gm-ink">{item.withdrawalId}</div>
          <div className="text-xs text-gm-ink-muted">{formatDateTimeVi(item.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'Người dùng',
      className: 'min-w-44',
      render: (item) => (
        <AdminEnrichedUserCell
          userId={item.userId}
          user={item.user}
          userFullName={item.userFullName}
          userEmail={item.userEmail}
        />
      ),
    },
    {
      key: 'coinAmount',
      header: 'Số xu rút',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <CoinBadge amount={item.coinAmount} size="sm" />
          {item.coinLocked && <Badge variant="warning">Đang khóa xu</Badge>}
          {item.status === 'FAILED' && !item.coinLocked && (
            <Badge variant="success">Đã hoàn xu</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'netVnd',
      header: 'Thực nhận VND',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="font-semibold text-gm-primary tabular-nums">
          {formatCurrencyVnd(item.netVnd)}
        </span>
      ),
    },
    {
      key: 'beneficiary',
      header: 'Tài khoản thụ hưởng',
      className: 'min-w-44',
      render: (item) => {
        const display = resolveWithdrawalRowDisplay(item);
        return (
          <div className="text-xs">
            <div className="font-semibold text-gm-ink">{display.bankLabel}</div>
            <div className="font-mono text-xs text-gm-ink-muted">{display.maskedAccount}</div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (item) => {
        const payoutBadge = resolveRowPayoutMethodBadge(item, 'Tự động (payOS)', 'Thủ công');
        const display = resolveWithdrawalRowDisplay(item);
        return (
          <div>
            <div className="flex flex-wrap items-center gap-1">
              <Badge variant={resolveWithdrawalBadge(item.status)}>
                {labels.formatWithdrawalStatus(item.status)}
              </Badge>
              {payoutBadge.badgeLabel && (
                <Badge variant={payoutBadge.effectiveMethod === 'MANUAL' ? 'primary' : 'neutral'}>
                  {payoutBadge.badgeLabel}
                </Badge>
              )}
            </div>
            {display.transferRef && (
              <div className="mt-1 font-mono text-xs text-gm-ink-muted">
                Mã TC: {display.transferRef}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (item) => {
        const display = resolveWithdrawalRowDisplay(item);
        return (
          <div className="flex flex-nowrap items-center justify-end gap-1.5">
            <IconButton
              icon="eye"
              variant="neutral"
              label="Chi tiết"
              onClick={() => {
                void dispatch(fetchAdminWithdrawalDetail(item.id));
              }}
            />

            {display.canManualTransfer && (
              <IconButton
                icon="wallet"
                variant="primary"
                label="Chuyển tiền thủ công"
                onClick={() => {
                  handleOpenManualTransfer(item);
                }}
              />
            )}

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
        );
      },
    },
  ];

  return (
    <AdminBillingShell title="Duyệt yêu cầu rút tiền người dùng">
      {wdState.error && (
        <InlineAlert
          variant="error"
          title="Không thể tải danh sách yêu cầu rút tiền"
          message={wdState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminWithdrawals(buildQuery()));
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar>
            <AdminSearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Tìm theo mã đơn rút, mã báo giá hoặc tài khoản..."
              ariaLabel="Tìm yêu cầu rút tiền"
            />
            <input
              type="number"
              min={1}
              aria-label="Lọc theo mã người dùng"
              value={userIdInput}
              onChange={(e) => {
                setPage(1);
                setUserIdInput(e.target.value);
              }}
              placeholder="Mã người dùng"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />
            <Select
              label="Trạng thái"
              ariaLabel="Mọi trạng thái đơn rút"
              value={statusFilter}
              options={WITHDRAWAL_STATUS_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setStatusFilter(value);
              }}
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={wdState.meta.page}
            hasNext={wdState.meta.hasNext}
            total={wdState.meta.total}
            totalPages={wdState.meta.totalPages}
            pageSize={wdState.meta.limit}
            itemCount={wdState.items.length}
            isLoading={wdState.status === 'loading'}
            onPageChange={setPage}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={wdState.items}
          getRowKey={(item) => item.id}
          isLoading={wdState.status === 'loading'}
          emptyTitle="Chưa có yêu cầu rút tiền"
          emptyDescription="Không có yêu cầu rút tiền nào khớp điều kiện lọc."
          emptyActionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
          onEmptyAction={hasActiveFilter ? handleResetFilters : undefined}
        />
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
