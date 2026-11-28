'use client';

/**
 * MỤC 3 — Màn hình Quản lý Thanh toán gói của User (`/admin/payments` — 100% Read-Only).
 * Tuyệt đối không có nút tạo/sửa/xóa giao dịch thanh toán; chỉ hỗ trợ lọc, tra cứu và xem đối soát.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Badge, Button, EmptyState, IconButton, Modal, SearchInput, Toast } from '@/components/ui';
import {
  clearAdminListErrors,
  clearSelectedAdminPayment,
  fetchAdminPaymentDetail,
  fetchAdminPayments,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminPaymentSortOption,
  AdminPaymentStatusFilter,
  AdminPaymentsQueryParams,
} from '@/features/admin-billing/types/adminM09.types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { parseOptionalFormInt, trimToUndefined } from '../utils/adminFormParsers';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_DATE_CLASS,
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
 * Maps payment status string to a UI `Badge` variant.
 *
 * @param status - Payment status code.
 * @returns Matching `Badge` variant.
 */
const resolvePaymentBadgeVariant = (status: string) => {
  const upper = status.toUpperCase();
  if (upper === 'PAID') {
    return 'success';
  }
  if (upper === 'PENDING' || upper === 'PAID_PENDING_SYNC') {
    return 'warning';
  }
  if (upper === 'FAILED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Renders the 100% Read-Only Admin Subscription Payments screen (`/admin/payments`).
 *
 * @returns Read-only payments reconciliation table and detail modal.
 */
export const AdminPaymentsReadOnlyView = () => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const paymentsState = useAppSelector((state) => state.adminBilling.payments);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [userIdInput, setUserIdInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminPaymentStatusFilter>('ALL');
  const [txTypeFilter, setTxTypeFilter] = useState<'ALL' | 'INITIAL' | 'RENEWAL'>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'BANK_TRANSFER' | 'DIRECT_DEBIT'>('ALL');
  const [planCode, setPlanCode] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState<AdminPaymentSortOption>('createdAt:desc');

  const buildQuery = (targetPage = page): AdminPaymentsQueryParams => {
    const parsedUser = parseOptionalFormInt(userIdInput);
    return {
      page: targetPage,
      limit: 20,
      search: trimToUndefined(search),
      userId: parsedUser && parsedUser > 0 ? parsedUser : undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      transactionType: txTypeFilter === 'ALL' ? undefined : txTypeFilter,
      paymentMethod: methodFilter === 'ALL' ? undefined : methodFilter,
      planCode: trimToUndefined(planCode),
      from: trimToUndefined(fromDate),
      to: trimToUndefined(toDate),
      sort,
    };
  };

  useEffect(() => {
    void dispatch(
      fetchAdminPayments({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        transactionType: txTypeFilter === 'ALL' ? undefined : txTypeFilter,
        paymentMethod: methodFilter === 'ALL' ? undefined : methodFilter,
        sort,
      }),
    );
  }, [dispatch, methodFilter, page, sort, statusFilter, txTypeFilter]);

  const detail = paymentsState.selectedDetail;

  return (
    <AdminBillingShell title={t('payments_page_title')}>
      <Toast
        isOpen={Boolean(paymentsState.error)}
        variant="error"
        title={t('common_error_title')}
        message={paymentsState.error ?? ''}
        actionLabel={t('common_retry')}
        onActionClick={() => {
          void dispatch(fetchAdminPayments(buildQuery()));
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
                placeholder={t('payments_search_placeholder')}
                className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
                onSubmit={() => {
                  setPage(1);
                  void dispatch(fetchAdminPayments(buildQuery(1)));
                }}
              />
            </div>

            <input
              type="number"
              min={1}
              value={userIdInput}
              onChange={(e) => {
                setUserIdInput(e.target.value);
              }}
              placeholder={t('common_filter_user_id')}
              className={ADMIN_FILTER_INPUT_CLASS}
            />

            <select
              value={statusFilter}
              onChange={(e) => {
                const v = e.target.value;
                setPage(1);
                if (
                  v === 'PENDING' ||
                  v === 'PAID' ||
                  v === 'FAILED' ||
                  v === 'EXPIRED' ||
                  v === 'CANCELLED'
                ) {
                  setStatusFilter(v);
                } else {
                  setStatusFilter('ALL');
                }
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="ALL">{t('payments_filter_status_all')}</option>
              <option value="PAID">{t('status_paid')}</option>
              <option value="PENDING">{t('status_pending')}</option>
              <option value="FAILED">{t('status_failed')}</option>
              <option value="EXPIRED">{t('status_expired')}</option>
              <option value="CANCELLED">{t('status_cancelled')}</option>
            </select>

            <select
              value={txTypeFilter}
              onChange={(e) => {
                const v = e.target.value;
                setPage(1);
                setTxTypeFilter(v === 'INITIAL' || v === 'RENEWAL' ? v : 'ALL');
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="ALL">{t('payments_filter_tx_all')}</option>
              <option value="INITIAL">{t('payments_tx_initial')}</option>
              <option value="RENEWAL">{t('payments_tx_renewal')}</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => {
                const v = e.target.value;
                setPage(1);
                setMethodFilter(v === 'BANK_TRANSFER' || v === 'DIRECT_DEBIT' ? v : 'ALL');
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="ALL">{t('payments_filter_method_all')}</option>
              <option value="BANK_TRANSFER">{t('payments_method_bank_transfer')}</option>
              <option value="DIRECT_DEBIT">{t('payments_method_direct_debit')}</option>
            </select>

            <input
              type="text"
              value={planCode}
              onChange={(e) => {
                setPlanCode(e.target.value);
              }}
              placeholder={t('payments_filter_plan_code')}
              className={ADMIN_FILTER_INPUT_CLASS}
            />

            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
              }}
              className={ADMIN_FILTER_DATE_CLASS}
            />

            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
              }}
              className={ADMIN_FILTER_DATE_CLASS}
            />

            <select
              value={sort}
              onChange={(e) => {
                const v = e.target.value;
                if (
                  v === 'createdAt:desc' ||
                  v === 'createdAt:asc' ||
                  v === 'paidAt:desc' ||
                  v === 'paidAt:asc' ||
                  v === 'amount:desc' ||
                  v === 'amount:asc'
                ) {
                  setSort(v);
                }
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="createdAt:desc">{t('payments_sort_created_desc')}</option>
              <option value="createdAt:asc">{t('payments_sort_created_asc')}</option>
              <option value="paidAt:desc">{t('payments_sort_paid_desc')}</option>
              <option value="amount:desc">{t('payments_sort_amount_desc')}</option>
              <option value="amount:asc">{t('payments_sort_amount_asc')}</option>
            </select>

            <Button
              variant="primary"
              size="sm"
              className="h-10 w-full shrink-0 sm:w-auto"
              onClick={() => {
                setPage(1);
                void dispatch(fetchAdminPayments(buildQuery(1)));
              }}
            >
              {t('common_apply_filter')}
            </Button>
          </div>
        }
        footer={
          <AdminPaginationBar
            meta={paymentsState.meta}
            isLoading={paymentsState.status === 'loading'}
            onPageChange={(nextPage) => {
              setPage(nextPage);
            }}
          />
        }
      >
        {paymentsState.status !== 'loading' && paymentsState.items.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('payments_empty_title')}
              description={t('payments_empty_desc')}
            />
          </AdminTableStateBox>
        )}

        {paymentsState.items.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('payments_col_order')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_user')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('payments_col_plan')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('payments_col_method')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>
                    {t('payments_col_amount')}
                  </th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_status')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('common_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {paymentsState.items.map((item) => (
                  <tr key={item.paymentId} className="hover:bg-[#F7F5F0]/60">
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="font-mono text-xs font-extrabold text-[#1C1F26]">
                        {item.orderCode}
                      </div>
                      <div className="text-[11px] font-medium text-[#5B6170]">
                        {formatDateTimeVi(item.createdAt)}
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#1C1F26]`}
                    >
                      #{item.userId}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="text-xs font-extrabold text-[#1C1F26]">{item.planCode}</div>
                      <div className="text-[11px] text-[#5B6170]">
                        {labels.formatPaymentTxType(item.transactionType)}
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-xs font-semibold whitespace-nowrap text-[#5B6170]`}
                    >
                      <div>{labels.formatPaymentMethod(item.paymentMethod)}</div>
                      <div className="text-[11px]">{item.provider}</div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-right font-extrabold whitespace-nowrap text-[#0E7C6B]`}
                    >
                      {formatCurrencyVnd(item.amountPaid > 0 ? item.amountPaid : item.amount)}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge variant={resolvePaymentBadgeVariant(item.status)}>
                          {labels.formatPaymentStatus(item.status)}
                        </Badge>
                        {item.isVerifiedPaid && (
                          <Badge variant="success">{t('payments_verified_badge')}</Badge>
                        )}
                      </div>
                    </td>
                    <td
                      aria-label={t('common_actions')}
                      className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                    >
                      <div className="flex flex-nowrap items-center justify-end gap-1.5">
                        <IconButton
                          icon="eye"
                          variant="neutral"
                          label={t('common_view_detail')}
                          onClick={() => {
                            void dispatch(fetchAdminPaymentDetail(item.paymentId));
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

      <Modal
        isOpen={Boolean(detail)}
        size="lg"
        onClose={() => {
          dispatch(clearSelectedAdminPayment());
        }}
        title={t('payments_detail_modal_title')}
        subtitle={detail ? `${detail.orderCode} · #${detail.paymentId}` : ''}
      >
        {detail && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4 sm:grid-cols-3">
              <div>
                <p className="font-semibold text-[#5B6170]">{t('common_user')}</p>
                <p className="mt-0.5 font-mono font-extrabold text-[#1C1F26]">#{detail.userId}</p>
              </div>
              <div>
                <p className="font-semibold text-[#5B6170]">{t('payments_col_amount')}</p>
                <p className="mt-0.5 font-extrabold text-[#0E7C6B]">
                  {formatCurrencyVnd(detail.amountPaid > 0 ? detail.amountPaid : detail.amount)}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#5B6170]">{t('payments_field_verified')}</p>
                <p className="mt-0.5 font-extrabold text-[#1C1F26]">
                  {detail.isVerifiedPaid ? t('payments_verified_yes') : t('payments_verified_no')}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#5B6170]">{t('payments_field_provider_tx')}</p>
                <p className="mt-0.5 font-mono font-bold text-[#1C1F26]">
                  {detail.providerTxId ?? '—'}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#5B6170]">{t('payments_field_paid_at')}</p>
                <p className="mt-0.5 font-bold text-[#1C1F26]">{formatDateTimeVi(detail.paidAt)}</p>
              </div>
              <div>
                <p className="font-semibold text-[#5B6170]">{t('payments_field_expires_at')}</p>
                <p className="mt-0.5 font-bold text-[#1C1F26]">
                  {formatDateTimeVi(detail.expiresAt)}
                </p>
              </div>
            </div>

            {detail.planSnapshot && (
              <div>
                <p className="mb-1.5 font-extrabold text-[#1C1F26]">
                  {t('payments_snapshot_heading')}
                </p>
                <pre className="overflow-x-auto rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3 font-mono text-[11px] text-[#1C1F26]">
                  {JSON.stringify(detail.planSnapshot, null, 2)}
                </pre>
              </div>
            )}

            {detail.paymentMetadataMasked && (
              <div>
                <p className="mb-1.5 font-extrabold text-[#1C1F26]">
                  {t('payments_metadata_heading')}
                </p>
                <pre className="overflow-x-auto rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3 font-mono text-[11px] text-[#1C1F26]">
                  {JSON.stringify(detail.paymentMetadataMasked, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminBillingShell>
  );
};
