'use client';

/**
 * MỤC 1 — Màn hình Quản lý Ngân hàng hỗ trợ Rút tiền (`/admin/banks`).
 * Mọi thao tác xóa ngân hàng hoặc xóa dòng nháp đều bắt buộc đi qua `AdminDeleteConfirmModal`.
 */

import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, EmptyState, IconButton, SearchInput, Toast } from '@/components/ui';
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
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { trimToNull, trimToUndefined } from '../utils/adminFormParsers';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import type { BulkBankDraftRow } from './AdminBankModals';
import { AdminBankFormModal, AdminBulkBanksModal } from './AdminBankModals';
import { AdminBillingShell } from './shared/AdminBillingShell';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_GROUP_CLASS,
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

type TriStateFilter = 'ALL' | 'TRUE' | 'FALSE';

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
      <Toast
        isOpen={banksState.lastBulkUpsertedCount !== null}
        variant="success"
        title="Hoàn tất nhập hàng loạt ngân hàng"
        message={`Đã đồng bộ thành công ${banksState.lastBulkUpsertedCount ?? 0} bản ghi ngân hàng.`}
        onClose={() => {
          dispatch(clearAdminBanksBulkFeedback());
        }}
      />

      <Toast
        isOpen={Boolean(banksState.error)}
        variant="error"
        title="Thao tác không thành công"
        message={banksState.error ?? ''}
        actionLabel="Tải lại"
        onActionClick={() => {
          void dispatch(fetchAdminBanks(buildQuery()));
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
                placeholder="Tìm theo mã BIN, mã ngân hàng, tên hoặc ghi chú..."
                className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
                onSubmit={() => {
                  void dispatch(fetchAdminBanks(buildQuery()));
                }}
              />
            </div>

            <div className={ADMIN_FILTER_GROUP_CLASS}>
              <select
                value={enabledFilter}
                onChange={(e) => {
                  const v = e.target.value;
                  setEnabledFilter(v === 'TRUE' || v === 'FALSE' ? v : 'ALL');
                }}
                aria-label="Kích hoạt chung"
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="TRUE">Đang bật</option>
                <option value="FALSE">Đang tắt</option>
              </select>

              <select
                value={withdrawalFilter}
                onChange={(e) => {
                  const v = e.target.value;
                  setWithdrawalFilter(v === 'TRUE' || v === 'FALSE' ? v : 'ALL');
                }}
                aria-label="Hỗ trợ rút tiền"
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">Mọi trạng thái rút tiền</option>
                <option value="TRUE">Có hỗ trợ rút tiền</option>
                <option value="FALSE">Không hỗ trợ rút tiền</option>
              </select>
            </div>
          </div>
        }
      >
        {banksState.status === 'loading' && banksState.items.length === 0 && (
          <AdminTableStateBox>
            <div className="h-40 animate-pulse rounded-2xl bg-[#F3EFE6]" />
          </AdminTableStateBox>
        )}

        {banksState.status !== 'loading' && banksState.items.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={96}
              title="Chưa có ngân hàng hỗ trợ"
              description="Không có ngân hàng nào khớp với bộ lọc hiện tại."
              actionLabel="Thêm ngân hàng"
              onActionClick={() => {
                setEditingBank(null);
                setFormOpen(true);
              }}
            />
          </AdminTableStateBox>
        )}

        {banksState.items.length > 0 && (
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>Mã BIN</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Ngân hàng</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Nghiệp vụ hỗ trợ</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Nguồn & cập nhật</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>Phiên bản</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA]">
                {banksState.items.map((bank) => (
                  <tr key={bank.id || bank.bankBin} className="hover:bg-[#FCF9F2]/60">
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-extrabold whitespace-nowrap text-[#23272D]`}
                    >
                      {bank.bankBin}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-52`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#23272D]">{bank.bankCode}</span>
                        <Badge variant={bank.enabled ? 'success' : 'neutral'}>
                          {bank.enabled ? 'Đang bật' : 'Đang tắt'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#7D828A]">
                        {bank.bankName}
                        {bank.shortName ? ` (${bank.shortName})` : ''}
                      </p>
                    </td>
                    <td
                      aria-label="Nghiệp vụ hỗ trợ"
                      className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                    >
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={bank.supportsWithdrawal ? 'primary' : 'neutral'}>
                          {bank.supportsWithdrawal ? 'Rút tiền bật' : 'Rút tiền tắt'}
                        </Badge>
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-xs font-semibold whitespace-nowrap text-[#7D828A]`}
                    >
                      <div>{bank.provider || 'VIETQR'}</div>
                      <div className="text-[11px]">{formatDateTimeVi(bank.updatedAt)}</div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#7D828A]`}
                    >
                      v{bank.version}
                    </td>
                    <td
                      aria-label="Thao tác"
                      className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                    >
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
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
