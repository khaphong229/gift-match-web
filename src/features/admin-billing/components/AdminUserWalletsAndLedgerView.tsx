'use client';

/**
 * MỤC 9 — Màn hình Theo dõi Ví xu & Sổ cái biến động xu User (`/admin/wallets` & `/admin/wallet/ledger`):
 * - Tuyệt đối Read-Only 100%: không có bất kỳ nút cộng/trừ xu thủ công nào để bảo toàn bất biến sổ cái.
 * - Tab 1 (`wallets`): Tra cứu số dư ví User (`GET /admin/wallets`), bấm "Xem lịch sử xu" chuyển sang Tab 2 lọc sẵn `userId`.
 * - Tab 2 (`ledger`): Sổ cái bất biến (`GET /admin/wallet/ledger`) lọc theo `userId`, `type`, `reasonCode`, `refType`, `refId`, `from`, `to`, `sort`.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert } from '@/components/ui';
import {
  fetchAdminDashboardCoinsSummary,
  fetchAdminUserWallets,
  fetchAdminWalletLedger,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminDashboardCoinsSummaryDto,
  AdminPaginationMetaDto,
} from '@/features/admin-billing/types/adminCommon.types';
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
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';

/**
 * Renders the 5 circulation KPI cards from `GET /admin/billing/dashboard`.
 *
 * @param props - Dashboard coin circulation summary DTO.
 * @returns KPI summary grid or `null` when unavailable.
 */
const WalletsDashboardKpiGrid = (props: { summary: AdminDashboardCoinsSummaryDto | null }) => {
  const t = useTranslations('AdminBilling');
  if (!props.summary) {
    return null;
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('wallets_kpi_total_wallets')}</p>
        <p className="mt-1 text-xl font-black text-[#1C1F26]">{props.summary.totalWallets}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('wallets_kpi_circulating')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.summary.totalCirculatingCoins} size="sm" />
        </div>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('wallets_col_available')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.summary.totalAvailableCoins} size="sm" />
        </div>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('wallets_col_locked')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.summary.totalLockedCoins} size="sm" />
        </div>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('wallets_kpi_pending_wd')}</p>
        <p className="mt-1 text-xl font-black text-[#0E7C6B]">
          {props.summary.pendingWithdrawalsCount}
        </p>
      </div>
    </div>
  );
};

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
  onPageChange: (page: number) => void;
  onInspectUserLedger: (userId: number) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      {props.error && (
        <div className="mb-4">
          <InlineAlert variant="error" title={t('common_error_title')} message={props.error} />
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          type="number"
          min={1}
          aria-label={t('common_filter_user_id')}
          value={props.walletUserId}
          onChange={(e) => {
            props.onUserIdChange(e.target.value);
          }}
          placeholder={t('common_filter_user_id')}
          className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
        />

        <input
          type="number"
          min={0}
          aria-label={t('wallets_filter_min_balance')}
          value={props.minBalance}
          onChange={(e) => {
            props.onMinBalanceChange(e.target.value);
          }}
          placeholder={t('wallets_filter_min_balance')}
          className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
        />

        <select
          aria-label={t('wallets_sort_balance_desc')}
          value={props.walletSort}
          onChange={(e) => {
            const v = e.target.value;
            if (
              v === 'coinBalance:desc' ||
              v === 'coinBalance:asc' ||
              v === 'updatedAt:desc' ||
              v === 'totalEarned:desc'
            ) {
              props.onSortChange(v);
            }
          }}
          className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
        >
          <option value="coinBalance:desc">{t('wallets_sort_balance_desc')}</option>
          <option value="coinBalance:asc">{t('wallets_sort_balance_asc')}</option>
          <option value="totalEarned:desc">{t('wallets_sort_earned_desc')}</option>
          <option value="updatedAt:desc">{t('wallets_sort_updated_desc')}</option>
        </select>
      </div>

      {!props.isLoading && props.wallets.length === 0 && (
        <EmptyState
          mascotVariant="empty"
          mascotSize={90}
          title={t('wallets_empty_title')}
          description={t('wallets_empty_desc')}
        />
      )}

      {props.wallets.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                <th className="px-2.5 py-3">{t('common_user')}</th>
                <th className="px-2.5 py-3">{t('wallets_col_total_balance')}</th>
                <th className="px-2.5 py-3">{t('wallets_col_available')}</th>
                <th className="px-2.5 py-3">{t('wallets_col_locked')}</th>
                <th className="px-2.5 py-3">{t('wallets_col_earned_spent')}</th>
                <th className="px-2.5 py-3 text-right">{t('common_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DED6]">
              {props.wallets.map((w) => (
                <tr key={w.userId} className="hover:bg-[#F7F5F0]/60">
                  <td className="px-2.5 py-3.5">
                    <div className="font-mono text-xs font-extrabold text-[#1C1F26]">
                      #{w.userId}
                    </div>
                    <div className="text-[11px] text-[#5B6170]">
                      {formatDateTimeVi(w.updatedAt)}
                    </div>
                  </td>
                  <td className="px-2.5 py-3.5">
                    <CoinBadge amount={w.coinBalance} size="sm" />
                  </td>
                  <td className="px-2.5 py-3.5 font-mono text-xs font-bold text-[#0E7C6B]">
                    {w.availableCoin}
                  </td>
                  <td className="px-2.5 py-3.5 font-mono text-xs font-bold text-[#B36B00]">
                    {w.lockedCoin}
                  </td>
                  <td className="px-2.5 py-3.5 font-mono text-xs text-[#5B6170]">
                    +{w.totalEarned} / -{w.totalSpent}
                  </td>
                  <td className="px-2.5 py-3.5 text-right" aria-label={t('common_actions')}>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<AppIcon name="eye" size={14} />}
                      onClick={() => {
                        props.onInspectUserLedger(w.userId);
                      }}
                    >
                      {t('wallets_view_ledger_btn')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminPaginationBar
        meta={props.meta}
        isLoading={props.isLoading}
        onPageChange={props.onPageChange}
      />
    </div>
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
  ledgerType: 'ALL' | 'CREDIT' | 'DEBIT';
  reasonCode: string;
  refType: string;
  refId: string;
  fromDate: string;
  toDate: string;
  ledgerSort: NonNullable<AdminWalletLedgerQueryParams['sort']>;
  onUserIdChange: (value: string) => void;
  onTypeChange: (value: 'ALL' | 'CREDIT' | 'DEBIT') => void;
  onReasonCodeChange: (value: string) => void;
  onRefTypeChange: (value: string) => void;
  onRefIdChange: (value: string) => void;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onSortChange: (value: NonNullable<AdminWalletLedgerQueryParams['sort']>) => void;
  onApplyFilter: () => void;
  onPageChange: (page: number) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      {props.error && (
        <div className="mb-4">
          <InlineAlert variant="error" title={t('common_error_title')} message={props.error} />
        </div>
      )}

      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="number"
          min={1}
          aria-label={t('common_filter_user_id')}
          value={props.ledgerUserId}
          onChange={(e) => {
            props.onUserIdChange(e.target.value);
          }}
          placeholder={t('common_filter_user_id')}
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
        />

        <select
          aria-label={t('ledger_filter_type_all')}
          value={props.ledgerType}
          onChange={(e) => {
            const v = e.target.value;
            props.onTypeChange(v === 'CREDIT' || v === 'DEBIT' ? v : 'ALL');
          }}
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
        >
          <option value="ALL">{t('ledger_filter_type_all')}</option>
          <option value="CREDIT">CREDIT (+)</option>
          <option value="DEBIT">DEBIT (-)</option>
        </select>

        <input
          type="text"
          aria-label="reasonCode"
          value={props.reasonCode}
          onChange={(e) => {
            props.onReasonCodeChange(e.target.value);
          }}
          placeholder="reasonCode (REWARD_VIDEO...)"
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#1C1F26]"
        />

        <select
          aria-label={t('payments_sort_created_desc')}
          value={props.ledgerSort}
          onChange={(e) => {
            const v = e.target.value;
            if (
              v === 'createdAt:desc' ||
              v === 'createdAt:asc' ||
              v === 'amount:desc' ||
              v === 'amount:asc'
            ) {
              props.onSortChange(v);
            }
          }}
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
        >
          <option value="createdAt:desc">{t('payments_sort_created_desc')}</option>
          <option value="createdAt:asc">{t('payments_sort_created_asc')}</option>
          <option value="amount:desc">{t('payments_sort_amount_desc')}</option>
          <option value="amount:asc">{t('payments_sort_amount_asc')}</option>
        </select>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          aria-label="refType"
          value={props.refType}
          onChange={(e) => {
            props.onRefTypeChange(e.target.value);
          }}
          placeholder="refType"
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#1C1F26]"
        />

        <input
          type="text"
          aria-label="refId"
          value={props.refId}
          onChange={(e) => {
            props.onRefIdChange(e.target.value);
          }}
          placeholder="refId"
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#1C1F26]"
        />

        <input
          type="date"
          aria-label="fromDate"
          value={props.fromDate}
          onChange={(e) => {
            props.onFromDateChange(e.target.value);
          }}
          className="h-10 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#1C1F26]"
        />

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="toDate"
            value={props.toDate}
            onChange={(e) => {
              props.onToDateChange(e.target.value);
            }}
            className="h-10 min-w-0 flex-1 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-semibold text-[#1C1F26]"
          />
          <Button variant="primary" size="sm" onClick={props.onApplyFilter}>
            {t('common_apply_filter')}
          </Button>
        </div>
      </div>

      {!props.isLoading && props.ledger.length === 0 && (
        <EmptyState
          mascotVariant="empty"
          mascotSize={90}
          title={t('ledger_empty_title')}
          description={t('ledger_empty_desc')}
        />
      )}

      {props.ledger.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                <th className="px-2.5 py-3">ID</th>
                <th className="px-2.5 py-3">{t('common_user')}</th>
                <th className="px-2.5 py-3">{t('ledger_col_type')}</th>
                <th className="px-2.5 py-3 text-right">{t('ledger_col_delta')}</th>
                <th className="px-2.5 py-3 text-right">{t('ledger_col_balance_after')}</th>
                <th className="px-2.5 py-3">{t('ledger_col_reason_ref')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DED6]">
              {props.ledger.map((row) => (
                <tr key={row.id} className="hover:bg-[#F7F5F0]/60">
                  <td className="px-2.5 py-3.5">
                    <div className="font-mono text-xs font-bold text-[#1C1F26]">#{row.id}</div>
                    <div className="text-[11px] text-[#5B6170]">
                      {formatDateTimeVi(row.createdAt)}
                    </div>
                  </td>
                  <td className="px-2.5 py-3.5 font-mono text-xs font-bold text-[#1C1F26]">
                    #{row.userId}
                  </td>
                  <td className="px-2.5 py-3.5">
                    <Badge variant={row.type === 'CREDIT' ? 'success' : 'error'}>{row.type}</Badge>
                  </td>
                  <td
                    className={`px-2.5 py-3.5 text-right font-mono text-xs font-extrabold ${
                      row.type === 'CREDIT' ? 'text-[#0E7C6B]' : 'text-[#C2321F]'
                    }`}
                  >
                    {row.type === 'CREDIT' ? `+${row.amount}` : `-${row.amount}`}
                  </td>
                  <td className="px-2.5 py-3.5 text-right font-mono text-xs font-bold text-[#1C1F26]">
                    {row.balanceAfter}
                  </td>
                  <td className="px-2.5 py-3.5 text-xs">
                    <div className="font-mono font-bold text-[#1C1F26]">{row.reasonCode}</div>
                    <div className="text-[11px] text-[#5B6170]">
                      {row.refType ?? '—'}: {row.refId ?? '—'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminPaginationBar
        meta={props.meta}
        isLoading={props.isLoading}
        onPageChange={props.onPageChange}
      />
    </div>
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
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.adminBilling.walletsAndLedger);

  const [tab, setTab] = useState<'wallets' | 'ledger'>(props.initialTab);

  const [walletPage, setWalletPage] = useState(1);
  const [walletUserId, setWalletUserId] = useState('');
  const [minBalance, setMinBalance] = useState('');
  const [walletSort, setWalletSort] = useState<AdminUserWalletsSortOption>('coinBalance:desc');

  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerUserId, setLedgerUserId] = useState('');
  const [ledgerType, setLedgerType] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [reasonCode, setReasonCode] = useState('');
  const [refType, setRefType] = useState('');
  const [refId, setRefId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [ledgerSort, setLedgerSort] =
    useState<NonNullable<AdminWalletLedgerQueryParams['sort']>>('createdAt:desc');

  useEffect(() => {
    void dispatch(fetchAdminDashboardCoinsSummary());
  }, [dispatch]);

  useEffect(() => {
    if (tab === 'wallets') {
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
      return;
    }

    const uid = parseOptionalFormInt(ledgerUserId);
    void dispatch(
      fetchAdminWalletLedger({
        page: ledgerPage,
        limit: 20,
        userId: uid !== undefined && uid > 0 ? uid : undefined,
        type: ledgerType === 'ALL' ? undefined : ledgerType,
        sort: ledgerSort,
      }),
    );
  }, [
    dispatch,
    ledgerPage,
    ledgerSort,
    ledgerType,
    ledgerUserId,
    minBalance,
    tab,
    walletPage,
    walletSort,
    walletUserId,
  ]);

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
    <AdminBillingShell title={t('wallets_page_title')} subtitle={t('wallets_page_subtitle')}>
      <WalletsDashboardKpiGrid summary={state.dashboardSummary} />

      <div className="flex items-center gap-2">
        <Button
          variant={tab === 'wallets' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            setTab('wallets');
          }}
        >
          {t('wallets_tab_list')}
        </Button>
        <Button
          variant={tab === 'ledger' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            setTab('ledger');
          }}
        >
          {t('wallets_tab_ledger')}
        </Button>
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
          onSortChange={setWalletSort}
          onPageChange={setWalletPage}
          onInspectUserLedger={(uid) => {
            setLedgerUserId(String(uid));
            setLedgerPage(1);
            setTab('ledger');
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
          onUserIdChange={setLedgerUserId}
          onTypeChange={setLedgerType}
          onReasonCodeChange={setReasonCode}
          onRefTypeChange={setRefType}
          onRefIdChange={setRefId}
          onFromDateChange={setFromDate}
          onToDateChange={setToDate}
          onSortChange={setLedgerSort}
          onApplyFilter={applyLedgerFilter}
          onPageChange={setLedgerPage}
        />
      )}
    </AdminBillingShell>
  );
};
