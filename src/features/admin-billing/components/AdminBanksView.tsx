'use client';

/**
 * MỤC 1 — Màn hình Quản lý Ngân hàng hỗ trợ Rút tiền (`/admin/banks`).
 * Mọi thao tác xóa ngân hàng hoặc xóa dòng nháp đều bắt buộc đi qua `AdminDeleteConfirmModal`.
 */

import { useEffect, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  AdminDataCard,
  AdminPagination,
  AdminSearchInput,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import { AppIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import { Badge, Button, IconButton, InlineAlert, Select, toast } from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import {
  bulkUpsertAdminBanks,
  clearAdminBanksBulkFeedback,
  clearAdminListErrors,
  clearAdminModuleErrors,
  createAdminBank,
  fetchAdminBanks,
  requestAdminDeleteConfirm,
  updateAdminBank,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import type {
  AdminBankItemDto,
  AdminBankListQueryParams,
} from '@/features/admin-billing/types/adminM09.types';
import { trimToNull, trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { useDebouncedValue } from '@/features/admin-billing/utils/useDebouncedValue';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import type { BulkBankDraftRow } from './AdminBankModals';
import { AdminBankFormModal, AdminBulkBanksModal } from './AdminBankModals';

type TriStateFilter = 'ALL' | 'TRUE' | 'FALSE';

const DEFAULT_BANKS_PAGE_SIZE = 10;

const ENABLED_FILTER_OPTIONS: SelectOption<TriStateFilter>[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'TRUE', label: 'Đang bật' },
  { value: 'FALSE', label: 'Đang tắt' },
];

const WITHDRAWAL_FILTER_OPTIONS: SelectOption<TriStateFilter>[] = [
  { value: 'ALL', label: 'Mọi trạng thái rút tiền' },
  { value: 'TRUE', label: 'Có hỗ trợ rút tiền' },
  { value: 'FALSE', label: 'Không hỗ trợ rút tiền' },
];

/**
 * Converts a tri-state UI select (`'ALL' | 'TRUE' | 'FALSE'`) into an optional boolean query param.
 *
 * @param val - Selected tri-state value.
 * @returns `true`, `false`, or `undefined`.
 */
const parseTriStateBoolean = (val: TriStateFilter): boolean | undefined => {
  if (val === 'TRUE') {
    return true;
  }
  if (val === 'FALSE') {
    return false;
  }
  return undefined;
};

/**
 * Renders a bank logo thumbnail inside the admin table with a fallback code badge when empty or broken.
 *
 * @param props - Bank logo URL, bank code, and display name for alt text.
 * @returns Crisp bordered logo avatar cell element.
 */
const AdminBankLogoThumbnail = (props: {
  logoUrl: string | null;
  bankCode: string;
  bankName: string;
}) => {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const trimmedUrl = props.logoUrl?.trim() ?? '';
  const hasImage = trimmedUrl.length > 0 && brokenUrl !== trimmedUrl;
  const fallbackText = props.bankCode.trim().slice(0, 4).toUpperCase() || 'BANK';

  return (
    <div className="relative flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gm-outline bg-white p-1">
      {hasImage ? (
        // oxlint-disable-next-line nextjs/no-img-element
        <img
          src={trimmedUrl}
          alt={props.bankName}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
          onError={() => {
            setBrokenUrl(trimmedUrl);
          }}
        />
      ) : (
        <span className="text-[10px] font-extrabold tracking-tight text-gm-ink-muted">
          {fallbackText}
        </span>
      )}
    </div>
  );
};

/**
 * Renders the Admin Supported Banks management screen (`/admin/banks`).
 *
 * @returns Admin Banks view wrapped in `AdminBillingShell`.
 */
export const AdminBanksView = () => {
  const dispatch = useAppDispatch();
  const banksState = useAppSelector((state) => state.adminBilling.banks);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [enabledFilter, setEnabledFilter] = useState<TriStateFilter>('ALL');
  const [withdrawalFilter, setWithdrawalFilter] = useState<TriStateFilter>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_BANKS_PAGE_SIZE);

  const [formOpen, setFormOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<AdminBankItemDto | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkDraftRows, setBulkDraftRows] = useState<BulkBankDraftRow[]>([]);

  const buildQuery = (): AdminBankListQueryParams => ({
    search: trimToUndefined(search),
    enabled: parseTriStateBoolean(enabledFilter),
    supportsWithdrawal: parseTriStateBoolean(withdrawalFilter),
  });

  useEffect(() => {
    void dispatch(
      fetchAdminBanks({
        search: trimToUndefined(debouncedSearch),
        enabled: parseTriStateBoolean(enabledFilter),
        supportsWithdrawal: parseTriStateBoolean(withdrawalFilter),
      }),
    );
  }, [debouncedSearch, dispatch, enabledFilter, withdrawalFilter]);

  useEffect(() => {
    if (banksState.lastBulkUpsertedCount === null) {
      return;
    }
    toast.success('Hoàn tất nhập hàng loạt ngân hàng', {
      message: `Đã đồng bộ thành công ${banksState.lastBulkUpsertedCount} bản ghi ngân hàng.`,
    });
    dispatch(clearAdminBanksBulkFeedback());
  }, [banksState.lastBulkUpsertedCount, dispatch]);

  const handleConfirmLocalDraft = (target: AdminDeleteConfirmTarget) => {
    if (target.kind === 'BULK_BANK_ROW') {
      setBulkDraftRows((prev) => prev.filter((row) => row.rowId !== target.rowId));
      return;
    }
    if (target.kind === 'BULK_BANK_CLEAR') {
      setBulkDraftRows([]);
    }
  };

  const handleQuickToggleEnabled = (bank: AdminBankItemDto) => {
    void dispatch(
      updateAdminBank({
        id: bank.id,
        expectedVersion: bank.version,
        enabled: !bank.enabled,
      }),
    );
  };

  const handleCreateSubmit = async (input: Parameters<typeof createAdminBank>[0]) => {
    const res = await dispatch(createAdminBank(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
    }
  };

  const handleUpdateSubmit = async (input: Parameters<typeof updateAdminBank>[0]) => {
    const res = await dispatch(updateAdminBank(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setFormOpen(false);
    }
  };

  const handleBulkSubmit = async (input: Parameters<typeof bulkUpsertAdminBanks>[0]) => {
    const res = await dispatch(bulkUpsertAdminBanks(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setBulkDraftRows([]);
      setBulkOpen(false);
    }
  };

  const columns: AdminTableColumn<AdminBankItemDto>[] = [
    {
      key: 'bankName',
      header: 'Tên đầy đủ',
      className: 'min-w-64',
      render: (bank) => (
        <div className="flex items-center gap-3">
          <AdminBankLogoThumbnail
            logoUrl={bank.logoUrl}
            bankCode={bank.bankCode}
            bankName={bank.bankName}
          />
          <span className="font-semibold text-gm-ink">{bank.bankName}</span>
        </div>
      ),
    },
    {
      key: 'bankBin',
      header: 'Mã BIN',
      className: 'whitespace-nowrap',
      render: (bank) => (
        <span className="font-mono text-xs font-semibold text-gm-ink">{bank.bankBin}</span>
      ),
    },
    {
      key: 'bankCode',
      header: 'Mã ngân hàng',
      className: 'whitespace-nowrap',
      render: (bank) => (
        <span className="font-mono text-xs font-semibold text-gm-ink uppercase">
          {bank.bankCode}
        </span>
      ),
    },
    {
      key: 'shortName',
      header: 'Tên viết tắt',
      className: 'whitespace-nowrap',
      render: (bank) => {
        const shortLabel = bank.shortName?.trim() ?? '';

        return (
          <span
            className={shortLabel.length > 0 ? 'font-semibold text-gm-ink' : 'text-gm-ink-muted'}
          >
            {shortLabel.length > 0 ? shortLabel : '—'}
          </span>
        );
      },
    },
    {
      key: 'displayOrder',
      header: 'Thứ tự hiển thị',
      align: 'center',
      className: 'whitespace-nowrap tabular-nums',
      render: (bank) => (
        <span className="text-xs font-semibold text-gm-ink">{bank.displayOrder}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (bank) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={bank.enabled ? 'success' : 'error'}>
            {bank.enabled ? 'Đang bật' : 'Đang tắt'}
          </Badge>
          <Badge variant={bank.supportsWithdrawal ? 'success' : 'error'}>
            {bank.supportsWithdrawal ? 'Rút tiền bật' : 'Rút tiền tắt'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'note',
      header: 'Ghi chú quản trị',
      className: 'max-w-56',
      render: (bank) => {
        const noteText = bank.note?.trim() ?? '';

        return (
          <span
            title={noteText.length > 0 ? noteText : undefined}
            className={`block truncate text-xs ${
              noteText.length > 0 ? 'text-gm-ink' : 'text-gm-ink-muted'
            }`}
          >
            {noteText.length > 0 ? noteText : '—'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Các thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (bank) => (
        <div className="flex flex-nowrap items-center justify-end gap-1.5">
          <IconButton
            icon="power"
            variant={bank.enabled ? 'warning' : 'success'}
            label={bank.enabled ? 'Tắt' : 'Bật'}
            onClick={() => {
              handleQuickToggleEnabled(bank);
            }}
          />
          <IconButton
            icon="edit"
            variant="primary"
            label="Chỉnh sửa"
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setEditingBank(bank);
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
                  kind: 'BANK',
                  id: bank.id,
                  bankCode: bank.bankCode,
                  bankName: bank.bankName,
                  bankBin: bank.bankBin,
                }),
              );
            }}
          />
        </div>
      ),
    },
  ];

  const totalItems = banksState.items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedBanks = banksState.items.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <AdminBillingShell
      title="Quản lý ngân hàng hỗ trợ"
      onConfirmLocalDraft={handleConfirmLocalDraft}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setBulkOpen(true);
            }}
          >
            Nhập hàng loạt
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setEditingBank(null);
              setFormOpen(true);
            }}
          >
            Thêm ngân hàng
          </Button>
        </>
      }
    >
      {banksState.error && (
        <InlineAlert
          variant="error"
          title="Không thể tải danh sách ngân hàng"
          message={banksState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminBanks(buildQuery()));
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
              placeholder="Tìm theo mã BIN, mã ngân hàng, tên hoặc ghi chú..."
              ariaLabel="Tìm kiếm ngân hàng hỗ trợ"
            />
            <Select
              label="Trạng thái"
              ariaLabel="Kích hoạt chung"
              value={enabledFilter}
              options={ENABLED_FILTER_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setEnabledFilter(value);
              }}
            />
            <Select
              label="Rút tiền"
              ariaLabel="Hỗ trợ rút tiền"
              value={withdrawalFilter}
              options={WITHDRAWAL_FILTER_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setWithdrawalFilter(value);
              }}
            />
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={safePage}
            hasNext={safePage < totalPages}
            total={totalItems}
            totalPages={totalPages}
            pageSize={pageSize}
            itemCount={pagedBanks.length}
            isLoading={banksState.status === 'loading'}
            onPageChange={setPage}
            onPageSizeChange={(nextPageSize) => {
              setPageSize(nextPageSize);
              setPage(1);
            }}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={pagedBanks}
          getRowKey={(bank) => bank.id || bank.bankBin}
          isLoading={banksState.status === 'loading'}
          emptyTitle="Chưa có ngân hàng hỗ trợ"
          emptyDescription="Không có ngân hàng nào khớp với bộ lọc hiện tại."
          emptyActionLabel="Thêm ngân hàng"
          onEmptyAction={() => {
            dispatch(clearAdminModuleErrors());
            setEditingBank(null);
            setFormOpen(true);
          }}
        />
      </AdminDataCard>

      {formOpen && (
        <AdminBankFormModal
          key={editingBank ? `edit-${editingBank.id}-${editingBank.version}` : 'create-bank'}
          isOpen={formOpen}
          editingBank={editingBank}
          isSubmitting={banksState.mutationStatus === 'loading'}
          mutationError={banksState.mutationError}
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

      <AdminBulkBanksModal
        isOpen={bulkOpen}
        draftRows={bulkDraftRows}
        isSubmitting={banksState.mutationStatus === 'loading'}
        mutationError={banksState.mutationError}
        onClose={() => {
          setBulkOpen(false);
        }}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onChangeDraftRows={setBulkDraftRows}
        onRequestRemoveDraftRow={(row) => {
          const codeLabel = trimToNull(row.bankCode) ?? '—';
          const nameLabel = trimToNull(row.bankName) ?? '—';
          const binLabel = trimToNull(row.bankBin) ?? '—';
          dispatch(
            requestAdminDeleteConfirm({
              kind: 'BULK_BANK_ROW',
              rowId: row.rowId,
              label: `${codeLabel} — ${nameLabel} (BIN: ${binLabel})`,
            }),
          );
        }}
        onRequestClearDrafts={() => {
          dispatch(
            requestAdminDeleteConfirm({
              kind: 'BULK_BANK_CLEAR',
              rowCount: bulkDraftRows.length,
            }),
          );
        }}
        onSubmitBulk={(input) => {
          void handleBulkSubmit(input);
        }}
      />
    </AdminBillingShell>
  );
};
