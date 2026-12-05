'use client';

/**
 * MỤC 1 — Màn hình Quản lý Ngân hàng hỗ trợ Rút tiền (`/admin/banks`).
 * Mọi thao tác xóa ngân hàng hoặc xóa dòng nháp đều bắt buộc đi qua `AdminDeleteConfirmModal`.
 */

import { useTranslations } from 'next-intl';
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
  const t = useTranslations('AdminBilling');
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
      title={t('banks_page_title')}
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
            {t('banks_bulk_open_btn')}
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
            {t('banks_add_single_btn')}
          </Button>
        </>
      }
    >
      <Toast
        isOpen={banksState.lastBulkUpsertedCount !== null}
        variant="success"
        title={t('banks_bulk_success_title')}
        message={t('banks_bulk_success_desc', { count: banksState.lastBulkUpsertedCount ?? 0 })}
        onClose={() => {
          dispatch(clearAdminBanksBulkFeedback());
        }}
      />

      <Toast
        isOpen={Boolean(banksState.error)}
        variant="error"
        title={t('common_error_title')}
        message={banksState.error ?? ''}
        actionLabel={t('common_retry')}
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
                placeholder={t('banks_search_placeholder')}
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
                aria-label={t('banks_flag_enabled')}
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">{t('banks_filter_enabled_all')}</option>
                <option value="TRUE">{t('banks_filter_enabled_true')}</option>
                <option value="FALSE">{t('banks_filter_enabled_false')}</option>
              </select>

              <select
                value={withdrawalFilter}
                onChange={(e) => {
                  const v = e.target.value;
                  setWithdrawalFilter(v === 'TRUE' || v === 'FALSE' ? v : 'ALL');
                }}
                aria-label={t('banks_flag_withdrawal')}
                className={ADMIN_FILTER_SELECT_CLASS}
              >
                <option value="ALL">{t('banks_filter_wd_all')}</option>
                <option value="TRUE">{t('banks_filter_wd_true')}</option>
                <option value="FALSE">{t('banks_filter_wd_false')}</option>
              </select>
            </div>
          </div>
        }
      >
        {banksState.status === 'loading' && banksState.items.length === 0 && (
          <AdminTableStateBox>
            <div className="h-40 animate-pulse rounded-2xl bg-[#EFECE6]" />
          </AdminTableStateBox>
        )}

        {banksState.status !== 'loading' && banksState.items.length === 0 && (
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={96}
              title={t('banks_empty_title')}
              description={t('banks_empty_desc')}
              actionLabel={t('banks_add_single_btn')}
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
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('banks_field_bin')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('banks_col_bank')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('banks_col_capabilities')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('banks_col_source')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_version')}</th>
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('common_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {banksState.items.map((bank) => (
                  <tr key={bank.id || bank.bankBin} className="hover:bg-[#F7F5F0]/60">
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-extrabold whitespace-nowrap text-[#1C1F26]`}
                    >
                      {bank.bankBin}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} min-w-52`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#1C1F26]">{bank.bankCode}</span>
                        <Badge variant={bank.enabled ? 'success' : 'neutral'}>
                          {bank.enabled ? t('common_enabled') : t('common_disabled')}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#5B6170]">
                        {bank.bankName}
                        {bank.shortName ? ` (${bank.shortName})` : ''}
                      </p>
                    </td>
                    <td
                      aria-label={t('banks_col_capabilities')}
                      className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                    >
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={bank.supportsWithdrawal ? 'primary' : 'neutral'}>
                          {bank.supportsWithdrawal
                            ? t('banks_badge_wd_on')
                            : t('banks_badge_wd_off')}
                        </Badge>
                      </div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-xs font-semibold whitespace-nowrap text-[#5B6170]`}
                    >
                      <div>{bank.provider || 'VIETQR'}</div>
                      <div className="text-[11px]">{formatDateTimeVi(bank.updatedAt)}</div>
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#5B6170]`}
                    >
                      v{bank.version}
                    </td>
                    <td
                      aria-label={t('common_actions')}
                      className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                    >
                      <div className="flex flex-nowrap items-center justify-end gap-1.5">
                        <IconButton
                          icon="power"
                          variant={bank.enabled ? 'warning' : 'success'}
                          label={bank.enabled ? t('common_turn_off') : t('common_turn_on')}
                          onClick={() => {
                            handleQuickToggleEnabled(bank);
                          }}
                        />
                        <IconButton
                          icon="edit"
                          variant="primary"
                          label={t('common_edit')}
                          onClick={() => {
                            dispatch(clearAdminModuleErrors());
                            setEditingBank(bank);
                            setFormOpen(true);
                          }}
                        />
                        <IconButton
                          icon="trash"
                          variant="danger"
                          label={t('common_delete')}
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
