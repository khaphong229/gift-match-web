'use client';

/**
 * MỤC 3 — Màn hình Quản lý Thanh toán gói của User (`/admin/payments` — 100% Read-Only).
 * Tuyệt đối không có nút tạo/sửa/xóa giao dịch thanh toán; chỉ hỗ trợ lọc, tra cứu và xem đối soát.
 */

import { useEffect, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  AdminDataCard,
  AdminDetailList,
  AdminPagination,
  AdminSearchInput,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import type { SelectOption } from '@/components/ui';
import { Badge, Button, DatePicker, IconButton, InlineAlert, Modal, Select } from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import { AdminEnrichedUserCell } from '@/features/admin-billing/components/shared/AdminEnrichedUserCell';
import {
  clearAdminListErrors,
  clearSelectedAdminPayment,
  fetchAdminPaymentDetail,
  fetchAdminPayments,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminPaymentListItemDto,
  AdminPaymentSortOption,
  AdminPaymentStatusFilter,
  AdminPaymentsQueryParams,
} from '@/features/admin-billing/types/adminM09.types';
import { trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { formatAdminUserLabel } from '@/features/admin-billing/utils/adminUserLabel';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

type PaymentStatusOption = 'ALL' | AdminPaymentStatusFilter;
type PaymentTxTypeOption = 'ALL' | 'INITIAL' | 'RENEWAL';
type PaymentMethodOption = 'ALL' | 'BANK_TRANSFER' | 'DIRECT_DEBIT';

const STATUS_FILTER_OPTIONS: SelectOption<PaymentStatusOption>[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'PENDING', label: 'Chờ xử lý' },
  { value: 'FAILED', label: 'Thất bại' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const TX_TYPE_FILTER_OPTIONS: SelectOption<PaymentTxTypeOption>[] = [
  { value: 'ALL', label: 'Mọi loại GD' },
  { value: 'INITIAL', label: 'Đăng ký mới' },
  { value: 'RENEWAL', label: 'Gia hạn tự động' },
];

const METHOD_FILTER_OPTIONS: SelectOption<PaymentMethodOption>[] = [
  { value: 'ALL', label: 'Mọi phương thức' },
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản ngân hàng' },
  { value: 'DIRECT_DEBIT', label: 'Trích nợ tự động' },
];

const SORT_OPTIONS: SelectOption<AdminPaymentSortOption>[] = [
  { value: 'createdAt:desc', label: 'Tạo mới nhất' },
  { value: 'createdAt:asc', label: 'Tạo cũ nhất' },
  { value: 'paidAt:desc', label: 'Thanh toán gần nhất' },
  { value: 'amount:desc', label: 'Số tiền giảm dần' },
  { value: 'amount:asc', label: 'Số tiền tăng dần' },
];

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
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const paymentsState = useAppSelector((state) => state.adminBilling.payments);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState<PaymentStatusOption>('ALL');
  const [txTypeFilter, setTxTypeFilter] = useState<PaymentTxTypeOption>('ALL');
  const [methodFilter, setMethodFilter] = useState<PaymentMethodOption>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState<AdminPaymentSortOption>('createdAt:desc');

  const buildQuery = (targetPage = page): AdminPaymentsQueryParams => ({
    page: targetPage,
    limit: 20,
    search: trimToUndefined(search),
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    transactionType: txTypeFilter === 'ALL' ? undefined : txTypeFilter,
    paymentMethod: methodFilter === 'ALL' ? undefined : methodFilter,
    from: trimToUndefined(fromDate),
    to: trimToUndefined(toDate),
    sort,
  });

  useEffect(() => {
    void dispatch(
      fetchAdminPayments({
        page,
        limit: 20,
        search: trimToUndefined(debouncedSearch),
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        transactionType: txTypeFilter === 'ALL' ? undefined : txTypeFilter,
        paymentMethod: methodFilter === 'ALL' ? undefined : methodFilter,
        from: trimToUndefined(fromDate),
        to: trimToUndefined(toDate),
        sort,
      }),
    );
  }, [
    debouncedSearch,
    dispatch,
    fromDate,
    methodFilter,
    page,
    sort,
    statusFilter,
    toDate,
    txTypeFilter,
  ]);

  const hasActiveFilter =
    search.trim().length > 0 ||
    statusFilter !== 'ALL' ||
    txTypeFilter !== 'ALL' ||
    methodFilter !== 'ALL' ||
    fromDate.length > 0 ||
    toDate.length > 0;

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTxTypeFilter('ALL');
    setMethodFilter('ALL');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const columns: AdminTableColumn<AdminPaymentListItemDto>[] = [
    {
      key: 'orderCode',
      header: 'Mã đơn',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div>
          <div className="font-mono text-xs font-semibold text-gm-ink">{item.orderCode}</div>
          <div className="text-xs font-medium text-gm-ink-muted">
            {formatDateTimeVi(item.createdAt)}
          </div>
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
      key: 'plan',
      header: 'Gói & loại GD',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div>
          <div className="text-xs font-semibold text-gm-ink">{item.planCode}</div>
          <div className="text-xs text-gm-ink-muted">
            {labels.formatPaymentTxType(item.transactionType)}
          </div>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Phương thức',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div className="text-xs text-gm-ink-muted">
          <div className="font-semibold text-gm-ink-secondary">
            {labels.formatPaymentMethod(item.paymentMethod)}
          </div>
          <div>{item.provider}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="font-semibold text-gm-primary tabular-nums">
          {formatCurrencyVnd(item.amountPaid > 0 ? item.amountPaid : item.amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div className="flex flex-wrap items-center gap-1">
          <Badge variant={resolvePaymentBadgeVariant(item.status)}>
            {labels.formatPaymentStatus(item.status)}
          </Badge>
          {item.isVerifiedPaid && <Badge variant="success">Đã xác thực</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div className="flex flex-nowrap items-center justify-end gap-1.5">
          <IconButton
            icon="eye"
            variant="neutral"
            label="Chi tiết"
            onClick={() => {
              void dispatch(fetchAdminPaymentDetail(item.paymentId));
            }}
          />
        </div>
      ),
    },
  ];

  const detail = paymentsState.selectedDetail;

  return (
    <AdminBillingShell title="Đối soát thanh toán gói của người dùng">
      {paymentsState.error && (
        <InlineAlert
          variant="error"
          title="Không thể tải danh sách thanh toán"
          message={paymentsState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminPayments(buildQuery()));
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar
            trailing={
              <Select
                label="Sắp xếp"
                ariaLabel="Sắp xếp giao dịch"
                value={sort}
                options={SORT_OPTIONS}
                onChange={(value) => {
                  setPage(1);
                  setSort(value);
                }}
              />
            }
          >
            <AdminSearchInput
              value={search}
              onChange={(value) => {
                setPage(1);
                setSearch(value);
              }}
              placeholder="Tìm mã đơn, mã gói cước, người dùng hoặc mã GD..."
              ariaLabel="Tìm giao dịch thanh toán gói"
            />
            <Select
              label="Trạng thái"
              ariaLabel="Trạng thái thanh toán"
              value={statusFilter}
              options={STATUS_FILTER_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setStatusFilter(value);
              }}
            />
            <Select
              label="Loại GD"
              ariaLabel="Loại giao dịch"
              value={txTypeFilter}
              options={TX_TYPE_FILTER_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setTxTypeFilter(value);
              }}
            />
            <Select
              label="Phương thức"
              ariaLabel="Phương thức thanh toán"
              value={methodFilter}
              options={METHOD_FILTER_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setMethodFilter(value);
              }}
            />
            <DatePicker
              size="md"
              value={fromDate}
              onChange={(value) => {
                setPage(1);
                setFromDate(value);
              }}
              placeholder="Từ ngày"
              ariaLabel="Từ ngày"
              className="sm:w-40"
            />
            <DatePicker
              size="md"
              value={toDate}
              onChange={(value) => {
                setPage(1);
                setToDate(value);
              }}
              placeholder="Đến ngày"
              ariaLabel="Đến ngày"
              className="sm:w-40"
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={paymentsState.meta.page}
            hasNext={paymentsState.meta.hasNext}
            total={paymentsState.meta.total}
            totalPages={paymentsState.meta.totalPages}
            pageSize={paymentsState.meta.limit}
            itemCount={paymentsState.items.length}
            isLoading={paymentsState.status === 'loading'}
            onPageChange={setPage}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={paymentsState.items}
          getRowKey={(item) => item.paymentId}
          isLoading={paymentsState.status === 'loading'}
          emptyTitle="Chưa có giao dịch thanh toán"
          emptyDescription="Không tìm thấy giao dịch thanh toán gói nào khớp với bộ lọc."
          emptyActionLabel={hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
          onEmptyAction={hasActiveFilter ? handleResetFilters : undefined}
        />
      </AdminDataCard>

      <Modal
        isOpen={Boolean(detail)}
        size="lg"
        onClose={() => {
          dispatch(clearSelectedAdminPayment());
        }}
        title="Chi tiết đối soát thanh toán gói"
        subtitle={detail ? `${detail.orderCode} · ${formatAdminUserLabel(detail)}` : ''}
        footer={
          <div className="flex items-center justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                dispatch(clearSelectedAdminPayment());
              }}
            >
              Đóng
            </Button>
          </div>
        }
      >
        {detail && (
          <div className="flex flex-col gap-5">
            <AdminDetailList
              title="Thông tin giao dịch"
              fields={[
                {
                  label: 'Người dùng',
                  value: (
                    <AdminEnrichedUserCell
                      userId={detail.userId}
                      user={detail.user}
                      userFullName={detail.userFullName}
                      userEmail={detail.userEmail}
                    />
                  ),
                },
                {
                  label: 'Số tiền',
                  value: (
                    <span className="font-bold text-gm-primary tabular-nums">
                      {formatCurrencyVnd(detail.amountPaid > 0 ? detail.amountPaid : detail.amount)}
                    </span>
                  ),
                },
                {
                  label: 'Gói & loại giao dịch',
                  value: `${detail.planCode} · ${labels.formatPaymentTxType(detail.transactionType)}`,
                },
                {
                  label: 'Phương thức thanh toán',
                  value: `${labels.formatPaymentMethod(detail.paymentMethod)} (${detail.provider})`,
                },
                {
                  label: 'Xác thực thanh toán tự động',
                  value: (
                    <Badge variant={detail.isVerifiedPaid ? 'success' : 'neutral'}>
                      {detail.isVerifiedPaid ? 'Đã xác thực' : 'Chưa xác thực'}
                    </Badge>
                  ),
                },
                {
                  label: 'Mã giao dịch đối tác',
                  value: <span className="font-mono">{detail.providerTxId ?? '—'}</span>,
                },
                {
                  label: 'Thanh toán lúc',
                  value: formatDateTimeVi(detail.paidAt),
                },
                {
                  label: 'Hết hạn lúc',
                  value: formatDateTimeVi(detail.expiresAt),
                },
              ]}
            />

            {detail.paymentMetadataMasked && (
              <section>
                <h3 className="mb-2 text-xs font-semibold text-gm-ink-muted">
                  Dữ liệu đối soát đính kèm (đã ẩn thông tin nhạy cảm)
                </h3>
                <pre className="overflow-x-auto rounded-gm-tile border border-gm-outline bg-gm-canvas p-3.5 font-mono text-xs text-gm-ink">
                  {JSON.stringify(detail.paymentMetadataMasked, null, 2)}
                </pre>
              </section>
            )}
          </div>
        )}
      </Modal>
    </AdminBillingShell>
  );
};
