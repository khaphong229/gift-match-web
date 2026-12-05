'use client';

/**
 * MỤC 9 — Màn hình Theo dõi Ví xu & Sổ cái biến động xu User (`/admin/wallets` & `/admin/wallet/ledger`):
 * - Tuyệt đối Read-Only 100%: không có bất kỳ nút cộng/trừ xu thủ công nào để bảo toàn bất biến sổ cái.
 * - Tab 1 (`wallets`): Tra cứu số dư ví User (`GET /admin/wallets`), bấm "Xem lịch sử xu" chuyển sang Tab 2 lọc sẵn `userId`.
 * - Tab 2 (`ledger`): Sổ cái bất biến (`GET /admin/wallet/ledger`) lọc theo `userId`, `type`, `reasonCode`, `refType`, `refId`, `from`, `to`, `sort`.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge, Button, CoinBadge, EmptyState, IconButton, Toast } from '@/components/ui';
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
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_DATE_CLASS,
  ADMIN_FILTER_GROUP_CLASS,
  ADMIN_FILTER_INPUT_CLASS,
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
  onDismissError: () => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <>
      <Toast
        isOpen={Boolean(props.error)}
        variant="error"
        title={t('common_error_title')}
        message={props.error ?? ''}
        onClose={props.onDismissError}
      />

      <AdminDataCard
        toolbar={
          <div className={ADMIN_FILTER_BAR_CLASS}>
            <div className={ADMIN_FILTER_GROUP_CLASS}>
              <input
                type="number"
                min={1}
                aria-label={t('common_filter_user_id')}
                value={props.walletUserId}
                onChange={(e) => {
                  props.onUserIdChange(e.target.value);
                }}
                placeholder={t('common_filter_user_id')}
                className={ADMIN_FILTER_INPUT_CLASS}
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
                className={ADMIN_FILTER_INPUT_CLASS}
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
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="coinBalance:desc">{t('wallets_sort_balance_desc')}</option>
                <option value="coinBalance:asc">{t('wallets_sort_balance_asc')}</option>
                <option value="totalEarned:desc">{t('wallets_sort_earned_desc')}</option>
                <option value="updatedAt:desc">{t('wallets_sort_updated_desc')}</option>
              </select>
            </div>
          </div>
        }
        footer={
          <AdminPaginationBar
            meta={props.meta}
            isLoading={props.isLoading}
            onPageChange={props.onPageChange}
          />
        }
      >
        {!props.isLoading && props.wallets.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('wallets_empty_title')}
              description={t('wallets_empty_desc')}
            />
          </AdminTableStateBox>
        )}

        {props.wallets.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_user')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wallets_col_total_balance')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wallets_col_available')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wallets_col_locked')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('wallets_col_earned_spent')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('common_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {props.wallets.map((w) => (
                  <tr key={w.userId} className="hover:bg-[#F7F5F0]/60">
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-48`}>
                      <AdminEnrichedUserCell
                        userId={w.userId}
                        user={w.user}
                        userFullName={w.userFullName}
                        userEmail={w.userEmail}
                        subText={formatDateTimeVi(w.updatedAt)}
                      />
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <CoinBadge amount={w.coinBalance} size="sm" />
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#0E7C6B]`}
                    >
                      {w.availableCoin}
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#B36B00]`}
                    >
                      {w.lockedCoin}
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs whitespace-nowrap text-[#5B6170]`}
                    >
                      +{w.totalEarned} / -{w.totalSpent}
                    </td>
                    <td className={ADMIN_TABLE_TD_CLASS} aria-label={t('common_actions')}>
                      <div className="flex flex-nowrap items-center justify-end gap-1.5">
                        <IconButton
                          icon="history"
                          variant="neutral"
                          label={t('wallets_view_ledger_btn')}
                          onClick={() => {
                            props.onInspectUserLedger(w.userId);
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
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
  onDismissError: () => void;
}) => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();

  return (
    <>
      <Toast
        isOpen={Boolean(props.error)}
        variant="error"
        title={t('common_error_title')}
        message={props.error ?? ''}
        onClose={props.onDismissError}
      />

      <AdminDataCard
        toolbar={
          <div className={ADMIN_FILTER_BAR_CLASS}>
            <div className={ADMIN_FILTER_GROUP_CLASS}>
              <input
                type="number"
                min={1}
                aria-label={t('common_filter_user_id')}
                value={props.ledgerUserId}
                onChange={(e) => {
                  props.onUserIdChange(e.target.value);
                }}
                placeholder={t('common_filter_user_id')}
                className={ADMIN_FILTER_INPUT_CLASS}
              />

              <select
                aria-label={t('ledger_filter_type_all')}
                value={props.ledgerType}
                onChange={(e) => {
                  const v = e.target.value;
                  props.onTypeChange(v === 'CREDIT' || v === 'DEBIT' ? v : 'ALL');
                }}
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">{t('ledger_filter_type_all')}</option>
                <option value="CREDIT">{t('ledger_type_credit')}</option>
                <option value="DEBIT">{t('ledger_type_debit')}</option>
              </select>

              <input
                type="text"
                aria-label={t('ledger_filter_reason_code')}
                value={props.reasonCode}
                onChange={(e) => {
                  props.onReasonCodeChange(e.target.value);
                }}
                placeholder={t('ledger_filter_reason_code')}
                className={ADMIN_FILTER_INPUT_CLASS}
              />

              <input
                type="text"
                aria-label={t('ledger_filter_ref_type')}
                value={props.refType}
                onChange={(e) => {
                  props.onRefTypeChange(e.target.value);
                }}
                placeholder={t('ledger_filter_ref_type')}
                className={ADMIN_FILTER_INPUT_CLASS}
              />

              <input
                type="text"
                aria-label={t('ledger_filter_ref_id')}
                value={props.refId}
                onChange={(e) => {
                  props.onRefIdChange(e.target.value);
                }}
                placeholder={t('ledger_filter_ref_id')}
                className={ADMIN_FILTER_INPUT_CLASS}
              />

              <input
                type="date"
                aria-label="fromDate"
                value={props.fromDate}
                onChange={(e) => {
                  props.onFromDateChange(e.target.value);
                }}
                className={ADMIN_FILTER_DATE_CLASS}
              />

              <input
                type="date"
                aria-label="toDate"
                value={props.toDate}
                onChange={(e) => {
                  props.onToDateChange(e.target.value);
                }}
                className={ADMIN_FILTER_DATE_CLASS}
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
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="createdAt:desc">{t('payments_sort_created_desc')}</option>
                <option value="createdAt:asc">{t('payments_sort_created_asc')}</option>
                <option value="amount:desc">{t('payments_sort_amount_desc')}</option>
                <option value="amount:asc">{t('payments_sort_amount_asc')}</option>
              </select>

              <Button
                variant="primary"
                size="sm"
                className="h-10 w-full shrink-0 sm:w-auto"
                onClick={props.onApplyFilter}
              >
                {t('common_apply_filter')}
              </Button>
            </div>
          </div>
        }
        footer={
          <AdminPaginationBar
            meta={props.meta}
            isLoading={props.isLoading}
            onPageChange={props.onPageChange}
          />
        }
      >
        {!props.isLoading && props.ledger.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('ledger_empty_title')}
              description={t('ledger_empty_desc')}
            />
          </AdminTableStateBox>
        )}

        {props.ledger.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>ID</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_user')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('ledger_col_type')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('ledger_col_delta')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>
                    {t('ledger_col_balance_after')}
                  </th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('ledger_col_reason_ref')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {props.ledger.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F7F5F0]/60">
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="font-mono text-xs font-bold text-[#1C1F26]">#{row.id}</div>
                      <div className="text-[11px] text-[#5B6170]">
                        {formatDateTimeVi(row.createdAt)}
                      </div>
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44`}>
                      <AdminEnrichedUserCell
                        userId={row.userId}
                        user={row.user}
                        userFullName={row.userFullName}
                        userEmail={row.userEmail}
                      />
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <Badge variant={row.type === 'CREDIT' ? 'success' : 'error'}>
                        {labels.formatLedgerType(row.type)}
                      </Badge>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-right font-mono text-xs font-extrabold whitespace-nowrap ${
                        row.type === 'CREDIT' ? 'text-[#0E7C6B]' : 'text-[#C2321F]'
                      }`}
                    >
                      {row.type === 'CREDIT'
                        ? `+${Math.abs(row.amount)}`
                        : `-${Math.abs(row.amount)}`}
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-right font-mono text-xs font-bold whitespace-nowrap text-[#1C1F26]`}
                    >
                      {row.balanceAfter}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} text-xs`}>
                      <div className="font-mono font-bold text-[#1C1F26]">{row.reasonCode}</div>
                      <div className="text-[11px] text-[#5B6170]">
                        {row.refType ?? '—'}: {row.refId ?? '—'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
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
  const t = useTranslations('AdminBilling');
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
  const [ledgerType, setLedgerType] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [reasonCode, setReasonCode] = useState('');
  const debouncedReasonCode = useDebouncedValue(reasonCode, 300);
  const [refType, setRefType] = useState('');
  const debouncedRefType = useDebouncedValue(refType, 300);
  const [refId, setRefId] = useState('');
  const debouncedRefId = useDebouncedValue(refId, 300);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [ledgerSort, setLedgerSort] =
    useState<NonNullable<AdminWalletLedgerQueryParams['sort']>>('createdAt:desc');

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
    <AdminBillingShell title={t('wallets_page_title')}>
      <div className="flex flex-wrap items-center gap-2">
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
          onDismissError={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}
    </AdminBillingShell>
  );
};
