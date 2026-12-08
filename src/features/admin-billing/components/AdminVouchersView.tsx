'use client';

/**
 * MỤC 6 — Màn hình Quản lý Kho Voucher & Lịch sử sử dụng (`/admin/vouchers`):
 * - Tab 1: Quản lý chương trình voucher (`GET / POST / PATCH / DELETE /admin/vouchers`) + nhập kho mã hàng loạt.
 * - Tab 2: Tra cứu lịch sử đổi & sử dụng voucher của User (`GET /admin/voucher-redemptions`, Read-Only, chỉ hiện `maskedCode`).
 */

import { useEffect, useState } from 'react';
import {
  ADMIN_INPUT_CLASS,
  AdminDataCard,
  AdminPagination,
  AdminSearchInput,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import type { AdminTableColumn } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  Chip,
  CoinBadge,
  IconButton,
  InlineAlert,
  Select,
  toast,
} from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import { AdminEnrichedUserCell } from '@/features/admin-billing/components/shared/AdminEnrichedUserCell';
import {
  clearAdminListErrors,
  clearAdminModuleErrors,
  clearAdminVoucherImportFeedback,
  clearSelectedAdminVoucher,
  createAdminVoucher,
  fetchAdminVoucherDetail,
  fetchAdminVoucherRedemptions,
  fetchAdminVouchers,
  importAdminVoucherCodes,
  requestAdminDeleteConfirm,
  updateAdminVoucher,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import type {
  AdminCreateVoucherInput,
  AdminImportVoucherCodesInput,
  AdminUpdateVoucherInput,
  AdminVoucherItemDto,
  AdminVoucherRedemptionItemDto,
  AdminVoucherRedemptionStatus,
  AdminVoucherStatus,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  parseOptionalFormInt,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  AdminVoucherDetailModal,
  AdminVoucherFormModal,
  AdminVoucherImportCodesModal,
  InlineVoucherCodeCopyBadge,
} from './AdminVoucherModals';

const REDEMPTION_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'ISSUED', label: 'Đã cấp mã' },
  { value: 'USED', label: 'Đã sử dụng' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'REVOKED', label: 'Đã thu hồi' },
];

const VOUCHER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'ACTIVE', label: 'Đang hoạt động' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PAUSED', label: 'Tạm dừng' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'DEPLETED', label: 'Hết mã' },
  { value: 'ARCHIVED', label: 'Đã lưu trữ' },
];

const VOUCHER_SOURCE_OPTIONS = [
  { value: 'ALL', label: 'Mọi nguồn phát hành' },
  { value: 'INTERNAL', label: 'Nội bộ hệ thống' },
  { value: 'THIRD_PARTY', label: 'Đối tác bên thứ ba' },
];

/**
 * Renders Tab 2 (`GET /admin/voucher-redemptions` — Read-Only, masked codes only).
 *
 * @returns Read-only voucher redemptions table panel.
 */
const VoucherRedemptionsTabPanel = () => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const vouchersState = useAppSelector((state) => state.adminBilling.vouchers);

  const [redPage, setRedPage] = useState(1);
  const [redSearch, setRedSearch] = useState('');
  const debouncedRedSearch = useDebouncedValue(redSearch, 300);
  const [redUserId, setRedUserId] = useState('');
  const debouncedRedUserId = useDebouncedValue(redUserId, 300);
  const [redVoucherId, setRedVoucherId] = useState('');
  const debouncedRedVoucherId = useDebouncedValue(redVoucherId, 400);
  const [redStatus, setRedStatus] = useState<'ALL' | AdminVoucherRedemptionStatus>('ALL');

  useEffect(() => {
    const uid = parseOptionalFormInt(debouncedRedUserId);
    void dispatch(
      fetchAdminVoucherRedemptions({
        page: redPage,
        limit: 20,
        status: redStatus === 'ALL' ? undefined : redStatus,
        voucherId: trimToUndefined(debouncedRedVoucherId),
        userId: uid && uid > 0 ? uid : undefined,
        search: trimToUndefined(debouncedRedSearch),
      }),
    );
  }, [debouncedRedSearch, debouncedRedUserId, debouncedRedVoucherId, dispatch, redPage, redStatus]);

  const redemptionColumns: AdminTableColumn<AdminVoucherRedemptionItemDto>[] = [
    {
      key: 'maskedCode',
      header: 'Mã đã che',
      className: 'whitespace-nowrap',
      render: (red) => (
        <span className="font-mono text-xs font-semibold text-gm-ink">{red.maskedCode}</span>
      ),
    },
    {
      key: 'user',
      header: 'Người dùng',
      className: 'min-w-44',
      render: (red) => (
        <AdminEnrichedUserCell
          userId={red.userId}
          user={red.user}
          userFullName={red.userFullName}
          userEmail={red.userEmail}
        />
      ),
    },
    {
      key: 'voucher',
      header: 'Chương trình ưu đãi',
      className: 'min-w-48',
      render: (red) => (
        <div>
          <div className="text-xs font-semibold text-gm-ink">{red.title}</div>
          <div className="text-xs text-gm-ink-muted">
            {labels.formatVoucherSourceType(red.source)}
          </div>
        </div>
      ),
    },
    {
      key: 'costCoin',
      header: 'Giá đổi (xu)',
      className: 'whitespace-nowrap',
      render: (red) => <CoinBadge amount={red.costCoin} size="sm" />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (red) => (
        <Badge variant={red.status === 'USED' ? 'success' : 'neutral'}>
          {labels.formatRedemptionStatus(red.status)}
        </Badge>
      ),
    },
    {
      key: 'redeemedAt',
      header: 'Thời điểm đổi',
      className: 'whitespace-nowrap',
      render: (red) => (
        <span className="text-xs font-medium text-gm-ink-muted">
          {formatDateTimeVi(red.redeemedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {vouchersState.redemptionsError && (
        <InlineAlert
          variant="error"
          title="Không thể tải lịch sử đổi ưu đãi"
          message={vouchersState.redemptionsError}
        />
      )}

      <AdminDataCard
        toolbar={
          <AdminToolbar>
            <AdminSearchInput
              value={redSearch}
              placeholder="Tìm theo mã đã che hoặc tên chương trình..."
              ariaLabel="Tìm theo mã đã che hoặc tên chương trình"
              onChange={(value) => {
                setRedPage(1);
                setRedSearch(value);
              }}
            />

            <input
              type="text"
              aria-label="Mã chương trình ưu đãi"
              value={redVoucherId}
              onChange={(e) => {
                setRedPage(1);
                setRedVoucherId(e.target.value);
              }}
              placeholder="Mã chương trình ưu đãi"
              className={`${ADMIN_INPUT_CLASS} h-10.5 w-full sm:w-44`}
            />

            <input
              type="number"
              min={1}
              aria-label="Lọc theo mã người dùng"
              value={redUserId}
              onChange={(e) => {
                setRedPage(1);
                setRedUserId(e.target.value);
              }}
              placeholder="Lọc theo mã người dùng"
              className={`${ADMIN_INPUT_CLASS} h-10.5 w-full sm:w-44`}
            />

            <Select
              size="sm"
              ariaLabel="Trạng thái"
              value={redStatus}
              options={REDEMPTION_STATUS_OPTIONS}
              onChange={(value) => {
                setRedPage(1);
                if (
                  value === 'ISSUED' ||
                  value === 'USED' ||
                  value === 'EXPIRED' ||
                  value === 'REVOKED'
                ) {
                  setRedStatus(value);
                } else {
                  setRedStatus('ALL');
                }
              }}
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={vouchersState.redemptionsMeta.page}
            hasNext={vouchersState.redemptionsMeta.hasNext}
            total={vouchersState.redemptionsMeta.total}
            totalPages={vouchersState.redemptionsMeta.totalPages}
            pageSize={vouchersState.redemptionsMeta.limit}
            itemCount={vouchersState.redemptions.length}
            isLoading={vouchersState.redemptionsStatus === 'loading'}
            onPageChange={(nextPage) => {
              setRedPage(nextPage);
            }}
          />
        }
      >
        <AdminTable
          columns={redemptionColumns}
          rows={vouchersState.redemptions}
          getRowKey={(red) => red.id}
          isLoading={vouchersState.redemptionsStatus === 'loading'}
          emptyTitle="Chưa có lịch sử đổi ưu đãi"
          emptyDescription="Chưa có lượt đổi mã ưu đãi nào khớp điều kiện lọc."
        />
      </AdminDataCard>
    </div>
  );
};

/**
 * Renders the Admin Voucher Inventory & Redemptions screen (`/admin/vouchers`).
 *
 * @returns Two-tab Voucher management & Read-Only Redemptions audit view.
 */
export const AdminVouchersView = () => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const vouchersState = useAppSelector((state) => state.adminBilling.vouchers);

  const [activeTab, setActiveTab] = useState<'vouchers' | 'redemptions'>('vouchers');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdminVoucherStatus>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'INTERNAL' | 'THIRD_PARTY'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<AdminVoucherItemDto | null>(null);
  const [importTarget, setImportTarget] = useState<AdminVoucherItemDto | null>(null);
  const [draftCodesText, setDraftCodesText] = useState('');

  useEffect(() => {
    if (activeTab !== 'vouchers') {
      return;
    }
    void dispatch(
      fetchAdminVouchers({
        page,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        sourceType: sourceFilter === 'ALL' ? undefined : sourceFilter,
        search: trimToUndefined(debouncedSearch),
      }),
    );
  }, [activeTab, debouncedSearch, dispatch, page, sourceFilter, statusFilter]);

  useEffect(() => {
    if (vouchersState.lastImportedCount === null || activeTab !== 'vouchers') {
      return;
    }
    toast.success('Hoàn tất nhập mã ưu đãi', {
      message: `Đã nạp thành công ${vouchersState.lastImportedCount} mã ưu đãi hợp lệ vào kho.`,
    });
    dispatch(clearAdminVoucherImportFeedback());
  }, [activeTab, dispatch, vouchersState.lastImportedCount]);

  const handleConfirmLocalDraft = (target: AdminDeleteConfirmTarget) => {
    if (target.kind === 'VOUCHER_IMPORT_CLEAR') {
      setDraftCodesText('');
    }
  };

  const handleCreateSubmit = async (input: AdminCreateVoucherInput) => {
    const res = await dispatch(createAdminVoucher(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
    }
  };

  const handleUpdateSubmit = async (input: AdminUpdateVoucherInput) => {
    const res = await dispatch(updateAdminVoucher(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
    }
  };

  const handleImportSubmit = async (input: AdminImportVoucherCodesInput) => {
    const res = await dispatch(importAdminVoucherCodes(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setDraftCodesText('');
      setImportTarget(null);
      if (vouchersState.selectedDetail?.id === input.voucherId) {
        void dispatch(fetchAdminVoucherDetail(input.voucherId));
      }
    }
  };

  const voucherColumns: AdminTableColumn<AdminVoucherItemDto>[] = [
    {
      key: 'campaign',
      header: 'Chương trình ưu đãi',
      className: 'min-w-64',
      render: (item) => (
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-gm-primary">{item.codePrefix}</span>
            <Badge variant="neutral">{labels.formatVoucherSourceType(item.sourceType)}</Badge>
            <Badge variant={item.codeMode === 'SINGLE_CODE' ? 'primary' : 'neutral'}>
              {item.codeMode === 'SINGLE_CODE' ? '1 mã duy nhất' : 'Kho nhiều mã'}
            </Badge>
          </div>
          <p className="mt-0.5 font-semibold text-gm-ink">{item.title}</p>
          {item.codeMode === 'SINGLE_CODE' && Boolean(item.singleCode ?? item.singleCodeMasked) && (
            <InlineVoucherCodeCopyBadge code={item.singleCode} maskedCode={item.singleCodeMasked} />
          )}
          <p className="text-xs text-gm-ink-muted">{formatDateTimeVi(item.validUntil)}</p>
        </div>
      ),
    },
    {
      key: 'costCoin',
      header: 'Giá đổi (xu)',
      className: 'whitespace-nowrap',
      render: (item) => <CoinBadge amount={item.costCoin} size="sm" />,
    },
    {
      key: 'inventory',
      header: 'Tồn kho & lượt cấp',
      className: 'whitespace-nowrap',
      render: (item) => (
        <div className="text-xs font-semibold text-gm-ink">
          <div>{`Khả dụng: ${item.availableQuantity}/${item.totalQuantity}`}</div>
          <div className="font-normal text-gm-ink-muted">{`Đã cấp: ${item.issuedCount}`}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (item) => (
        <Badge variant={item.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {labels.formatVoucherStatus(item.status)}
        </Badge>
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
              void dispatch(fetchAdminVoucherDetail(item.id));
            }}
          />
          {item.codeMode !== 'SINGLE_CODE' && (
            <IconButton
              icon="upload"
              variant="primary"
              label="Nhập kho mã"
              onClick={() => {
                dispatch(clearAdminModuleErrors());
                setDraftCodesText('');
                setImportTarget(item);
              }}
            />
          )}
          <IconButton
            icon="edit"
            variant="primary"
            label="Chỉnh sửa"
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setEditingVoucher(item);
              setFormOpen(true);
            }}
          />
          <IconButton
            icon="trash"
            variant="danger"
            label="Xóa"
            onClick={() => {
              dispatch(
                requestAdminDeleteConfirm({
                  kind: 'VOUCHER',
                  id: item.id,
                  codePrefix: item.codePrefix,
                  title: item.title,
                  issuedCount: item.issuedCount,
                  availableQuantity: item.availableQuantity,
                }),
              );
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <AdminBillingShell
      title="Quản lý kho ưu đãi & lịch sử sử dụng"
      onConfirmLocalDraft={handleConfirmLocalDraft}
      actions={
        activeTab === 'vouchers' ? (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setEditingVoucher(null);
              setFormOpen(true);
            }}
          >
            Tạo ưu đãi mới
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Chip
          isSelected={activeTab === 'vouchers'}
          onClick={() => {
            setActiveTab('vouchers');
          }}
        >
          Danh sách chương trình ưu đãi
        </Chip>
        <Chip
          isSelected={activeTab === 'redemptions'}
          onClick={() => {
            setActiveTab('redemptions');
          }}
        >
          Lịch sử người dùng đổi & dùng (chỉ đọc)
        </Chip>
      </div>

      {activeTab === 'vouchers' && vouchersState.error && (
        <InlineAlert
          variant="error"
          title="Thao tác không thành công"
          message={vouchersState.error}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      {activeTab === 'vouchers' && (
        <AdminDataCard
          toolbar={
            <AdminToolbar>
              <AdminSearchInput
                value={search}
                placeholder="Tìm theo tiền tố mã hoặc tên chương trình..."
                ariaLabel="Tìm theo tiền tố mã hoặc tên chương trình"
                onChange={(value) => {
                  setPage(1);
                  setSearch(value);
                }}
              />

              <Select
                size="sm"
                ariaLabel="Trạng thái"
                value={statusFilter}
                options={VOUCHER_STATUS_OPTIONS}
                onChange={(value) => {
                  setPage(1);
                  if (
                    value === 'DRAFT' ||
                    value === 'ACTIVE' ||
                    value === 'PAUSED' ||
                    value === 'EXPIRED' ||
                    value === 'DEPLETED' ||
                    value === 'ARCHIVED'
                  ) {
                    setStatusFilter(value);
                  } else {
                    setStatusFilter('ALL');
                  }
                }}
              />

              <Select
                size="sm"
                ariaLabel="Nguồn phát hành"
                value={sourceFilter}
                options={VOUCHER_SOURCE_OPTIONS}
                onChange={(value) => {
                  setPage(1);
                  setSourceFilter(value === 'INTERNAL' || value === 'THIRD_PARTY' ? value : 'ALL');
                }}
              />
            </AdminToolbar>
          }
          footer={
            <AdminPagination
              page={vouchersState.meta.page}
              hasNext={vouchersState.meta.hasNext}
              total={vouchersState.meta.total}
              totalPages={vouchersState.meta.totalPages}
              pageSize={vouchersState.meta.limit}
              itemCount={vouchersState.items.length}
              isLoading={vouchersState.status === 'loading'}
              onPageChange={(nextPage) => {
                setPage(nextPage);
              }}
            />
          }
        >
          <AdminTable
            columns={voucherColumns}
            rows={vouchersState.items}
            getRowKey={(item) => item.id}
            isLoading={vouchersState.status === 'loading'}
            emptyTitle="Chưa có chương trình ưu đãi"
            emptyDescription="Tạo chương trình ưu đãi nội bộ hoặc đối tác thứ ba để người dùng đổi bằng xu thưởng."
          />
        </AdminDataCard>
      )}

      {activeTab === 'redemptions' && <VoucherRedemptionsTabPanel />}

      {formOpen && (
        <AdminVoucherFormModal
          key={editingVoucher ? `vc-${editingVoucher.id}-${editingVoucher.version}` : 'vc-new'}
          isOpen={formOpen}
          editingVoucher={editingVoucher}
          isSubmitting={vouchersState.mutationStatus === 'loading'}
          error={vouchersState.mutationError}
          onClose={() => {
            setFormOpen(false);
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onSubmitCreate={(input) => {
            void handleCreateSubmit(input);
          }}
          onSubmitUpdate={(input) => {
            void handleUpdateSubmit(input);
          }}
        />
      )}

      <AdminVoucherImportCodesModal
        key={importTarget ? `vc-imp-${importTarget.id}` : 'vc-imp-none'}
        voucher={importTarget}
        draftCodesText={draftCodesText}
        isSubmitting={vouchersState.mutationStatus === 'loading'}
        error={vouchersState.mutationError}
        onChangeDraftCodesText={setDraftCodesText}
        onRequestClearDraftCodes={(codeCount) => {
          dispatch(
            requestAdminDeleteConfirm({
              kind: 'VOUCHER_IMPORT_CLEAR',
              codeCount,
            }),
          );
        }}
        onClose={() => {
          setImportTarget(null);
        }}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onSubmit={(input) => {
          void handleImportSubmit(input);
        }}
      />

      <AdminVoucherDetailModal
        voucher={vouchersState.selectedDetail}
        onOpenImport={(targetVoucher) => {
          dispatch(clearAdminModuleErrors());
          setDraftCodesText('');
          setImportTarget(targetVoucher);
        }}
        onClose={() => {
          dispatch(clearSelectedAdminVoucher());
        }}
      />
    </AdminBillingShell>
  );
};
