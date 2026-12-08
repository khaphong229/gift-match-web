'use client';

/**
 * MỤC 9 — Màn hình Theo dõi Ví xu & Sổ cái biến động xu User (`/admin/wallets` & `/admin/wallet/ledger`):
 * - Tuyệt đối Read-Only 100%: không có bất kỳ nút cộng/trừ xu thủ công nào để bảo toàn bất biến sổ cái.
 * - Tab 1 (`wallets`): Tra cứu số dư ví User (`GET /admin/wallets`), bấm "Xem lịch sử xu" chuyển sang Tab 2 lọc sẵn `userId`.
 * - Tab 2 (`ledger`): Sổ cái bất biến (`GET /admin/wallet/ledger`) lọc theo `userId`, `type`, `reasonCode`, `refType`, `refId`, `from`, `to`, `sort`.
 */

import { useEffect, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  ADMIN_INPUT_CLASS,
  AdminDataCard,
  AdminPagination,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import type { SelectOption } from '@/components/ui';
import {
  Badge,
  Button,
  Chip,
  CoinBadge,
  DatePicker,
  IconButton,
  InlineAlert,
  Select,
} from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import { AdminEnrichedUserCell } from '@/features/admin-billing/components/shared/AdminEnrichedUserCell';
import {
  clearAdminListErrors,
  fetchAdminUserWallets,
  fetchAdminWalletLedger,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminPaginationMetaDto } from '@/features/admin-billing/types/adminCommon.types';
import type {
  AdminUserWalletListItemDto,
  AdminUserWalletsSortOption,
  AdminWalletLedgerItemDto,
  AdminWalletLedgerQueryParams,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

type LedgerTypeFilterOption = 'ALL' | 'CREDIT' | 'DEBIT';
type LedgerSortOption = NonNullable<AdminWalletLedgerQueryParams['sort']>;

const WALLET_SORT_OPTIONS: SelectOption<AdminUserWalletsSortOption>[] = [
  { value: 'coinBalance:desc', label: 'Số dư giảm dần' },
  { value: 'coinBalance:asc', label: 'Số dư tăng dần' },
  { value: 'totalEarned:desc', label: 'Tổng xu tích lũy cao nhất' },
  { value: 'updatedAt:desc', label: 'Biến động gần nhất' },
];

const LEDGER_TYPE_OPTIONS: SelectOption<LedgerTypeFilterOption>[] = [
  { value: 'ALL', label: 'Tất cả bút toán' },
  { value: 'CREDIT', label: 'Cộng xu (+)' },
  { value: 'DEBIT', label: 'Trừ xu (-)' },
];

const LEDGER_SORT_OPTIONS: SelectOption<LedgerSortOption>[] = [
  { value: 'createdAt:desc', label: 'Tạo mới nhất' },
  { value: 'createdAt:asc', label: 'Tạo cũ nhất' },
  { value: 'amount:desc', label: 'Số tiền giảm dần' },
  { value: 'amount:asc', label: 'Số tiền tăng dần' },
];

/**
 * Renders Tab 1 (`wallets`) — User Wallets balance list (`GET /admin/wallets`).
 *
 * @param props - Wallets slice data, filter state, and "View Ledger" navigation handler.
 * @returns Read-only user wallets table panel.
 */
const UserWalletsTabPanel = (props: {
  wallets: AdminUserWalletListItemDto[];
  meta: AdminPaginationMetaDto;
  isLoading: boolean;
  error: string | null;
  walletUserId: string;
  minBalance: string;
  walletSort: AdminUserWalletsSortOption;
  onUserIdChange: (value: string) => void;
  onMinBalanceChange: (value: string) => void;
  onSortChange: (value: AdminUserWalletsSortOption) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onInspectUserLedger: (userId: number) => void;
  onDismissError: () => void;
}) => {
  const hasActiveFilter =
    props.walletUserId.trim().length > 0 || props.minBalance.trim().length > 0;

  const columns: AdminTableColumn<AdminUserWalletListItemDto>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      className: 'min-w-48',
      render: (w) => (
        <AdminEnrichedUserCell
          userId={w.userId}
          user={w.user}
          userFullName={w.userFullName}
          userEmail={w.userEmail}
          subText={formatDateTimeVi(w.updatedAt)}
        />
      ),
    },
    {
      key: 'coinBalance',
      header: 'Tổng số dư xu',
      className: 'whitespace-nowrap',
      render: (w) => <CoinBadge amount={w.coinBalance} size="sm" />,
    },
    {
      key: 'availableCoin',
      header: 'Xu khả dụng',
      className: 'whitespace-nowrap',
      render: (w) => (
        <span className="font-mono text-xs font-semibold text-gm-primary tabular-nums">
          {w.availableCoin}
        </span>
      ),
    },
    {
      key: 'lockedCoin',
      header: 'Xu đang khóa',
      className: 'whitespace-nowrap',
      render: (w) => (
        <span className="font-mono text-xs font-semibold text-gm-coin-ink tabular-nums">
          {w.lockedCoin}
        </span>
      ),
    },
    {
      key: 'totals',
      header: 'Tổng nhận / đã tiêu',
      className: 'whitespace-nowrap',
      render: (w) => (
        <span className="font-mono text-xs text-gm-ink-muted tabular-nums">
          +{w.totalEarned} / -{w.totalSpent}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (w) => (
        <div className="flex flex-nowrap items-center justify-end gap-1.5">
          <IconButton
            icon="history"
            variant="neutral"
            label="Xem lịch sử xu"
            onClick={() => {
              props.onInspectUserLedger(w.userId);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      {props.error && (
        <InlineAlert
          variant="error"
          title="Không thể tải danh sách ví xu"
          message={props.error}
          actionLabel="Tải lại"
          onActionClick={props.onRetry}
          onClose={props.onDismissError}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar
            trailing={
              <Select
                label="Sắp xếp"
                ariaLabel="Sắp xếp ví xu"
                value={props.walletSort}
                options={WALLET_SORT_OPTIONS}
                onChange={props.onSortChange}
              />
            }
          >
            <input
              type="number"
              min={1}
              aria-label="Lọc theo mã người dùng"
              value={props.walletUserId}
              onChange={(e) => {
                props.onUserIdChange(e.target.value);
              }}
              placeholder="Mã người dùng"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />

            <input
              type="number"
              min={0}
              aria-label="Số dư tối thiểu"
              value={props.minBalance}
              onChange={(e) => {
                props.onMinBalanceChange(e.target.value);
              }}
              placeholder="Số dư tối thiểu"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={props.meta.page}
            hasNext={props.meta.hasNext}
            total={props.meta.total}
            totalPages={props.meta.totalPages}
            pageSize={props.meta.limit}
            itemCount={props.wallets.length}
            isLoading={props.isLoading}
            onPageChange={props.onPageChange}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={props.wallets}
          getRowKey={(w) => w.userId}
          isLoading={props.isLoading}
          emptyTitle="Không tìm thấy ví xu"
          emptyDescription="Không có ví người dùng nào khớp điều kiện lọc."
          emptyActionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
          onEmptyAction={hasActiveFilter ? props.onResetFilters : undefined}
        />
      </AdminDataCard>
    </>
  );
};

/**
 * Renders Tab 2 (`ledger`) — Immutable Coin Ledger (`GET /admin/wallet/ledger`).
 *
 * @param props - Ledger entries, pagination meta, and filter controls.
 * @returns Read-only immutable coin ledger panel.
 */
const WalletLedgerTabPanel = (props: {
  ledger: AdminWalletLedgerItemDto[];
  meta: AdminPaginationMetaDto;
  isLoading: boolean;
  error: string | null;
  ledgerUserId: string;
  ledgerType: LedgerTypeFilterOption;
  reasonCode: string;
  refType: string;
  refId: string;
  fromDate: string;
  toDate: string;
  ledgerSort: LedgerSortOption;
  onUserIdChange: (value: string) => void;
  onTypeChange: (value: LedgerTypeFilterOption) => void;
  onReasonCodeChange: (value: string) => void;
  onRefTypeChange: (value: string) => void;
  onRefIdChange: (value: string) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onSortChange: (value: LedgerSortOption) => void;
  onApplyFilter: () => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onDismissError: () => void;
}) => {
  const labels = useAdminBillingLabels();

  const hasActiveFilter =
    props.ledgerUserId.trim().length > 0 ||
    props.ledgerType !== 'ALL' ||
    props.reasonCode.trim().length > 0 ||
    props.refType.trim().length > 0 ||
    props.refId.trim().length > 0 ||
    props.fromDate.length > 0 ||
    props.toDate.length > 0;

  const columns: AdminTableColumn<AdminWalletLedgerItemDto>[] = [
    {
      key: 'id',
      header: 'ID',
      className: 'whitespace-nowrap',
      render: (row) => (
        <div>
          <div className="font-mono text-xs font-semibold text-gm-ink">#{row.id}</div>
          <div className="text-xs text-gm-ink-muted">{formatDateTimeVi(row.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'Người dùng',
      className: 'min-w-44',
      render: (row) => (
        <AdminEnrichedUserCell
          userId={row.userId}
          user={row.user}
          userFullName={row.userFullName}
          userEmail={row.userEmail}
        />
      ),
    },
    {
      key: 'type',
      header: 'Loại bút toán',
      className: 'whitespace-nowrap',
      render: (row) => (
        <Badge variant={row.type === 'CREDIT' ? 'success' : 'error'}>
          {labels.formatLedgerType(row.type)}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Biến động xu',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            row.type === 'CREDIT' ? 'text-gm-success' : 'text-gm-error'
          }`}
        >
          {row.type === 'CREDIT' ? `+${Math.abs(row.amount)}` : `-${Math.abs(row.amount)}`}
        </span>
      ),
    },
    {
      key: 'balanceAfter',
      header: 'Số dư sau GD',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-gm-ink tabular-nums">
          {row.balanceAfter}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Mã lý do & tham chiếu',
      render: (row) => (
        <div className="text-xs">
          <div className="font-mono font-semibold text-gm-ink">{row.reasonCode}</div>
          <div className="text-xs text-gm-ink-muted">
            {row.refType ?? '—'}: {row.refId ?? '—'}
          </div>
        </div>
      ),
    },
  ];

  return (
    <>
      {props.error && (
        <InlineAlert
          variant="error"
          title="Không thể tải sổ cái biến động xu"
          message={props.error}
          actionLabel="Tải lại"
          onActionClick={props.onApplyFilter}
          onClose={props.onDismissError}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar
            trailing={
              <>
                <Select
                  label="Sắp xếp"
                  ariaLabel="Sắp xếp sổ cái"
                  value={props.ledgerSort}
                  options={LEDGER_SORT_OPTIONS}
                  onChange={props.onSortChange}
                />
                <Button variant="primary" size="sm" onClick={props.onApplyFilter}>
                  Lọc
                </Button>
              </>
            }
          >
            <input
              type="number"
              min={1}
              aria-label="Lọc theo mã người dùng"
              value={props.ledgerUserId}
              onChange={(e) => {
                props.onUserIdChange(e.target.value);
              }}
              placeholder="Mã người dùng"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />

            <Select
              label="Bút toán"
              ariaLabel="Tất cả bút toán"
              value={props.ledgerType}
              options={LEDGER_TYPE_OPTIONS}
              onChange={props.onTypeChange}
            />

            <input
              type="text"
              aria-label="Mã lý do biến động"
              value={props.reasonCode}
              onChange={(e) => {
                props.onReasonCodeChange(e.target.value);
              }}
              placeholder="Mã lý do..."
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />

            <input
              type="text"
              aria-label="Loại tham chiếu"
              value={props.refType}
              onChange={(e) => {
                props.onRefTypeChange(e.target.value);
              }}
              placeholder="Loại tham chiếu"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />

            <input
              type="text"
              aria-label="Mã tham chiếu"
              value={props.refId}
              onChange={(e) => {
                props.onRefIdChange(e.target.value);
              }}
              placeholder="Mã tham chiếu"
              className={`${ADMIN_INPUT_CLASS} h-10.5! w-full sm:w-36`}
            />

            <DatePicker
              size="md"
              value={props.fromDate}
              onChange={props.onFromDateChange}
              placeholder="Từ ngày"
              ariaLabel="Từ ngày"
              className="sm:w-40"
            />

            <DatePicker
              size="md"
              value={props.toDate}
              onChange={props.onToDateChange}
              placeholder="Đến ngày"
              ariaLabel="Đến ngày"
              className="sm:w-40"
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={props.meta.page}
            hasNext={props.meta.hasNext}
            total={props.meta.total}
            totalPages={props.meta.totalPages}
            pageSize={props.meta.limit}
            itemCount={props.ledger.length}
            isLoading={props.isLoading}
            onPageChange={props.onPageChange}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={props.ledger}
          getRowKey={(row) => row.id}
          isLoading={props.isLoading}
          emptyTitle="Chưa có bút toán sổ cái"
          emptyDescription="Không có bút toán sổ cái nào khớp với điều kiện lọc."
          emptyActionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
          onEmptyAction={hasActiveFilter ? props.onResetFilters : undefined}
        />
      </AdminDataCard>
    </>
  );
};

/**
 * Renders the 100% Read-Only User Wallets & Immutable Coin Ledger screen
 * (`/admin/wallets` & `/admin/wallet/ledger`).
 *
 * @param props - Initial active tab (`'wallets'` or `'ledger'`).
 * @returns Dual-tab Wallets & Ledger view.
 */
export const AdminUserWalletsAndLedgerView = (props: { initialTab: 'wallets' | 'ledger' }) => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.adminBilling.walletsAndLedger);

  const [tab, setTab] = useState<'wallets' | 'ledger'>(props.initialTab);

  const [walletPage, setWalletPage] = useState(1);
  const [walletUserId, setWalletUserId] = useState('');
  const debouncedWalletUserId = useDebouncedValue(walletUserId, 300);
  const [minBalance, setMinBalance] = useState('');
  const debouncedMinBalance = useDebouncedValue(minBalance, 300);
  const [walletSort, setWalletSort] = useState<AdminUserWalletsSortOption>('coinBalance:desc');

  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerUserId, setLedgerUserId] = useState('');
  const debouncedLedgerUserId = useDebouncedValue(ledgerUserId, 300);
  const [ledgerType, setLedgerType] = useState<LedgerTypeFilterOption>('ALL');
  const [reasonCode, setReasonCode] = useState('');
  const debouncedReasonCode = useDebouncedValue(reasonCode, 300);
  const [refType, setRefType] = useState('');
  const debouncedRefType = useDebouncedValue(refType, 300);
  const [refId, setRefId] = useState('');
  const debouncedRefId = useDebouncedValue(refId, 300);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [ledgerSort, setLedgerSort] = useState<LedgerSortOption>('createdAt:desc');

  useEffect(() => {
    if (tab === 'wallets') {
      const uid = parseOptionalFormInt(debouncedWalletUserId);
      const minB = parseOptionalFormInt(debouncedMinBalance);
      void dispatch(
        fetchAdminUserWallets({
          page: walletPage,
          limit: 20,
          userId: uid !== undefined && uid > 0 ? uid : undefined,
          minBalance: minB !== undefined && minB >= 0 ? minB : undefined,
          sort: walletSort,
        }),
      );
      return;
    }

    const uid = parseOptionalFormInt(debouncedLedgerUserId);
    void dispatch(
      fetchAdminWalletLedger({
        page: ledgerPage,
        limit: 20,
        userId: uid !== undefined && uid > 0 ? uid : undefined,
        type: ledgerType === 'ALL' ? undefined : ledgerType,
        reasonCode: trimToUndefined(debouncedReasonCode),
        refType: trimToUndefined(debouncedRefType),
        refId: trimToUndefined(debouncedRefId),
        from: trimToUndefined(fromDate),
        to: trimToUndefined(toDate),
        sort: ledgerSort,
      }),
    );
  }, [
    debouncedLedgerUserId,
    debouncedMinBalance,
    debouncedReasonCode,
    debouncedRefId,
    debouncedRefType,
    debouncedWalletUserId,
    dispatch,
    fromDate,
    ledgerPage,
    ledgerSort,
    ledgerType,
    tab,
    toDate,
    walletPage,
    walletSort,
  ]);

  const retryWalletsFetch = () => {
    const uid = parseOptionalFormInt(walletUserId);
    const minB = parseOptionalFormInt(minBalance);
    void dispatch(
      fetchAdminUserWallets({
        page: walletPage,
        limit: 20,
        userId: uid !== undefined && uid > 0 ? uid : undefined,
        minBalance: minB !== undefined && minB >= 0 ? minB : undefined,
        sort: walletSort,
      }),
    );
  };

  const applyLedgerFilter = () => {
    const uid = parseOptionalFormInt(ledgerUserId);
    setLedgerPage(1);
    void dispatch(
      fetchAdminWalletLedger({
        page: 1,
        limit: 20,
        userId: uid !== undefined && uid > 0 ? uid : undefined,
        type: ledgerType === 'ALL' ? undefined : ledgerType,
        reasonCode: trimToUndefined(reasonCode),
        refType: trimToUndefined(refType),
        refId: trimToUndefined(refId),
        from: trimToUndefined(fromDate),
        to: trimToUndefined(toDate),
        sort: ledgerSort,
      }),
    );
  };

  return (
    <AdminBillingShell title="Theo dõi ví xu & sổ cái biến động xu">
      <div className="flex flex-wrap items-center gap-2">
        <Chip
          isSelected={tab === 'wallets'}
          onClick={() => {
            setTab('wallets');
          }}
        >
          Danh sách ví xu người dùng
        </Chip>
        <Chip
          isSelected={tab === 'ledger'}
          onClick={() => {
            setTab('ledger');
          }}
        >
          Sổ cái biến động xu (bất biến)
        </Chip>
      </div>

      {tab === 'wallets' ? (
        <UserWalletsTabPanel
          wallets={state.wallets}
          meta={state.walletsMeta}
          isLoading={state.walletsStatus === 'loading'}
          error={state.walletsError}
          walletUserId={walletUserId}
          minBalance={minBalance}
          walletSort={walletSort}
          onUserIdChange={(val) => {
            setWalletPage(1);
            setWalletUserId(val);
          }}
          onMinBalanceChange={(val) => {
            setWalletPage(1);
            setMinBalance(val);
          }}
          onSortChange={(val) => {
            setWalletPage(1);
            setWalletSort(val);
          }}
          onResetFilters={() => {
            setWalletUserId('');
            setMinBalance('');
            setWalletPage(1);
          }}
          onRetry={retryWalletsFetch}
          onPageChange={setWalletPage}
          onInspectUserLedger={(uid) => {
            setLedgerUserId(String(uid));
            setLedgerPage(1);
            setTab('ledger');
          }}
          onDismissError={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      ) : (
        <WalletLedgerTabPanel
          ledger={state.ledger}
          meta={state.ledgerMeta}
          isLoading={state.ledgerStatus === 'loading'}
          error={state.ledgerError}
          ledgerUserId={ledgerUserId}
          ledgerType={ledgerType}
          reasonCode={reasonCode}
          refType={refType}
          refId={refId}
          fromDate={fromDate}
          toDate={toDate}
          ledgerSort={ledgerSort}
          onUserIdChange={(val) => {
            setLedgerPage(1);
            setLedgerUserId(val);
          }}
          onTypeChange={(val) => {
            setLedgerPage(1);
            setLedgerType(val);
          }}
          onReasonCodeChange={(val) => {
            setLedgerPage(1);
            setReasonCode(val);
          }}
          onRefTypeChange={(val) => {
            setLedgerPage(1);
            setRefType(val);
          }}
          onRefIdChange={(val) => {
            setLedgerPage(1);
            setRefId(val);
          }}
          onFromDateChange={(val) => {
            setLedgerPage(1);
            setFromDate(val);
          }}
          onToDateChange={(val) => {
            setLedgerPage(1);
            setToDate(val);
          }}
          onSortChange={(val) => {
            setLedgerPage(1);
            setLedgerSort(val);
          }}
          onApplyFilter={applyLedgerFilter}
          onResetFilters={() => {
            setLedgerUserId('');
            setLedgerType('ALL');
            setReasonCode('');
            setRefType('');
            setRefId('');
            setFromDate('');
            setToDate('');
            setLedgerPage(1);
          }}
          onPageChange={setLedgerPage}
          onDismissError={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}
    </AdminBillingShell>
  );
};
