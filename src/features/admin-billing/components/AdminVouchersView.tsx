'use client';

/**
 * MỤC 6 — Màn hình Quản lý Kho Voucher & Lịch sử sử dụng (`/admin/vouchers`):
 * - Tab 1: Quản lý chương trình voucher (`GET / POST / PATCH / DELETE /admin/vouchers`) + nhập kho mã hàng loạt.
 * - Tab 2: Tra cứu lịch sử đổi & sử dụng voucher của User (`GET /admin/voucher-redemptions`, Read-Only, chỉ hiện `maskedCode`).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert, SearchInput } from '@/components/ui';
import {
  clearAdminModuleErrors,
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
  AdminVoucherRedemptionStatus,
  AdminVoucherStatus,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { parseOptionalFormInt, trimToUndefined } from '../utils/adminFormParsers';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import {
  AdminVoucherDetailModal,
  AdminVoucherFormModal,
  AdminVoucherImportCodesModal,
  InlineVoucherCodeCopyBadge,
} from './AdminVoucherModals';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';

/**
 * Renders Tab 2 (`GET /admin/voucher-redemptions` — Read-Only, masked codes only).
 *
 * @returns Read-only voucher redemptions table panel.
 */
const VoucherRedemptionsTabPanel = () => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const vouchersState = useAppSelector((state) => state.adminBilling.vouchers);

  const [redPage, setRedPage] = useState(1);
  const [redSearch, setRedSearch] = useState('');
  const [redUserId, setRedUserId] = useState('');
  const [redVoucherId, setRedVoucherId] = useState('');
  const [redStatus, setRedStatus] = useState<'ALL' | AdminVoucherRedemptionStatus>('ALL');

  const buildRedemptionsQuery = (targetPage = redPage) => {
    const uid = parseOptionalFormInt(redUserId);
    return {
      page: targetPage,
      limit: 20,
      status: redStatus === 'ALL' ? undefined : redStatus,
      voucherId: trimToUndefined(redVoucherId),
      userId: uid && uid > 0 ? uid : undefined,
      search: trimToUndefined(redSearch),
    };
  };

  useEffect(() => {
    const uid = parseOptionalFormInt(redUserId);
    void dispatch(
      fetchAdminVoucherRedemptions({
        page: redPage,
        limit: 20,
        status: redStatus === 'ALL' ? undefined : redStatus,
        voucherId: trimToUndefined(redVoucherId),
        userId: uid && uid > 0 ? uid : undefined,
      }),
    );
  }, [dispatch, redPage, redStatus, redUserId, redVoucherId]);

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2">
          <SearchInput
            value={redSearch}
            placeholder={t('vouchers_red_search_placeholder')}
            onChange={(e) => {
              setRedSearch(e.target.value);
            }}
            onSubmit={() => {
              setRedPage(1);
              void dispatch(fetchAdminVoucherRedemptions(buildRedemptionsQuery(1)));
            }}
          />
        </div>

        <input
          type="text"
          aria-label={t('vouchers_filter_voucher_id')}
          value={redVoucherId}
          onChange={(e) => {
            setRedVoucherId(e.target.value);
          }}
          placeholder={t('vouchers_filter_voucher_id')}
          className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
        />

        <input
          type="number"
          min={1}
          aria-label={t('common_filter_user_id')}
          value={redUserId}
          onChange={(e) => {
            setRedUserId(e.target.value);
          }}
          placeholder={t('common_filter_user_id')}
          className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1C1F26]"
        />

        <select
          value={redStatus}
          aria-label={t('common_status')}
          onChange={(e) => {
            const v = e.target.value;
            setRedPage(1);
            if (v === 'ISSUED' || v === 'USED' || v === 'EXPIRED' || v === 'REVOKED') {
              setRedStatus(v);
            } else {
              setRedStatus('ALL');
            }
          }}
          className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
        >
          <option value="ALL">{t('vouchers_filter_status_all')}</option>
          <option value="ISSUED">{t('vouchers_red_status_issued')}</option>
          <option value="USED">{t('vouchers_red_status_used')}</option>
          <option value="EXPIRED">{t('status_expired')}</option>
          <option value="REVOKED">{t('vouchers_red_status_revoked')}</option>
        </select>
      </div>

      {vouchersState.redemptionsStatus !== 'loading' && vouchersState.redemptions.length === 0 && (
        <EmptyState
          mascotVariant="empty"
          mascotSize={90}
          title={t('vouchers_red_empty_title')}
          description={t('vouchers_red_empty_desc')}
        />
      )}

      {vouchersState.redemptions.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                <th className="px-2.5 py-3">{t('vouchers_col_masked_code')}</th>
                <th className="px-2.5 py-3">{t('common_user')}</th>
                <th className="px-2.5 py-3">{t('vouchers_col_campaign')}</th>
                <th className="px-2.5 py-3">{t('vouchers_field_cost_coin')}</th>
                <th className="px-2.5 py-3">{t('common_status')}</th>
                <th className="px-2.5 py-3">{t('vouchers_col_redeemed_at')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DED6]">
              {vouchersState.redemptions.map((red) => (
                <tr key={red.id} className="hover:bg-[#F7F5F0]/60">
                  <td className="px-2.5 py-3.5 font-mono text-xs font-extrabold text-[#1C1F26]">
                    {red.maskedCode}
                  </td>
                  <td className="px-2.5 py-3.5 font-mono text-xs font-bold text-[#1C1F26]">
                    #{red.userId}
                  </td>
                  <td className="px-2.5 py-3.5">
                    <div className="text-xs font-extrabold text-[#1C1F26]">{red.title}</div>
                    <div className="text-[11px] text-[#5B6170]">
                      {labels.formatVoucherSourceType(red.source)}
                    </div>
                  </td>
                  <td className="px-2.5 py-3.5">
                    <CoinBadge amount={red.costCoin} size="sm" />
                  </td>
                  <td className="px-2.5 py-3.5">
                    <Badge variant={red.status === 'USED' ? 'success' : 'neutral'}>
                      {labels.formatRedemptionStatus(red.status)}
                    </Badge>
                  </td>
                  <td className="px-2.5 py-3.5 text-xs font-medium text-[#5B6170]">
                    {formatDateTimeVi(red.redeemedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminPaginationBar
        meta={vouchersState.redemptionsMeta}
        isLoading={vouchersState.redemptionsStatus === 'loading'}
        onPageChange={(nextPage) => {
          setRedPage(nextPage);
        }}
      />
    </div>
  );
};

/**
 * Renders the Admin Voucher Inventory & Redemptions screen (`/admin/vouchers`).
 *
 * @returns Two-tab Voucher management & Read-Only Redemptions audit view.
 */
export const AdminVouchersView = () => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const vouchersState = useAppSelector((state) => state.adminBilling.vouchers);

  const [activeTab, setActiveTab] = useState<'vouchers' | 'redemptions'>('vouchers');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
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
      }),
    );
  }, [activeTab, dispatch, page, sourceFilter, statusFilter]);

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

  return (
    <AdminBillingShell
      title={t('vouchers_page_title')}
      subtitle={t('vouchers_page_subtitle')}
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
            {t('vouchers_create_btn')}
          </Button>
        ) : undefined
      }
    >
      <div className="flex items-center gap-2">
        <Button
          variant={activeTab === 'vouchers' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            setActiveTab('vouchers');
          }}
        >
          {t('vouchers_tab_inventory')}
        </Button>
        <Button
          variant={activeTab === 'redemptions' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            setActiveTab('redemptions');
          }}
        >
          {t('vouchers_tab_redemptions')}
        </Button>
      </div>

      {vouchersState.lastImportedCount !== null && activeTab === 'vouchers' && (
        <InlineAlert
          variant="success"
          title={t('vouchers_import_success_title')}
          message={t('vouchers_import_success_desc', { count: vouchersState.lastImportedCount })}
        />
      )}

      {activeTab === 'vouchers' && (
        <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
          {vouchersState.error && (
            <div className="mb-4">
              <InlineAlert
                variant="error"
                title={t('common_error_title')}
                message={vouchersState.error}
              />
            </div>
          )}

          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <SearchInput
                value={search}
                placeholder={t('vouchers_search_placeholder')}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
                onSubmit={() => {
                  setPage(1);
                  void dispatch(
                    fetchAdminVouchers({
                      page: 1,
                      limit: 20,
                      status: statusFilter === 'ALL' ? undefined : statusFilter,
                      sourceType: sourceFilter === 'ALL' ? undefined : sourceFilter,
                      search: trimToUndefined(search),
                    }),
                  );
                }}
              />
            </div>

            <select
              value={statusFilter}
              aria-label={t('common_status')}
              onChange={(e) => {
                const v = e.target.value;
                setPage(1);
                if (
                  v === 'DRAFT' ||
                  v === 'ACTIVE' ||
                  v === 'PAUSED' ||
                  v === 'EXPIRED' ||
                  v === 'DEPLETED' ||
                  v === 'ARCHIVED'
                ) {
                  setStatusFilter(v);
                } else {
                  setStatusFilter('ALL');
                }
              }}
              className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
            >
              <option value="ALL">{t('vouchers_filter_status_all')}</option>
              <option value="ACTIVE">{t('status_active')}</option>
              <option value="DRAFT">{t('status_draft')}</option>
              <option value="PAUSED">{t('status_paused')}</option>
              <option value="EXPIRED">{t('status_expired')}</option>
              <option value="DEPLETED">{t('status_depleted')}</option>
              <option value="ARCHIVED">{t('status_archived')}</option>
            </select>

            <select
              value={sourceFilter}
              aria-label={t('vouchers_field_source_type')}
              onChange={(e) => {
                const v = e.target.value;
                setPage(1);
                setSourceFilter(v === 'INTERNAL' || v === 'THIRD_PARTY' ? v : 'ALL');
              }}
              className="h-10.5 rounded-full border border-[#DAD6CE] bg-[#FAF8F4] px-3.5 text-xs font-bold text-[#1C1F26]"
            >
              <option value="ALL">{t('vouchers_filter_source_all')}</option>
              <option value="INTERNAL">{t('vouchers_source_internal')}</option>
              <option value="THIRD_PARTY">{t('vouchers_source_third_party')}</option>
            </select>
          </div>

          {vouchersState.status !== 'loading' && vouchersState.items.length === 0 && (
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('vouchers_empty_title')}
              description={t('vouchers_empty_desc')}
            />
          )}

          {vouchersState.items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                    <th className="px-2.5 py-3">{t('vouchers_col_campaign')}</th>
                    <th className="px-2.5 py-3">{t('vouchers_field_cost_coin')}</th>
                    <th className="px-2.5 py-3">{t('vouchers_col_stock')}</th>
                    <th className="px-2.5 py-3">{t('common_status')}</th>
                    <th className="px-2.5 py-3 text-right">{t('common_actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DED6]">
                  {vouchersState.items.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F7F5F0]/60">
                      <td className="px-2.5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-extrabold text-[#0E7C6B]">
                            {item.codePrefix}
                          </span>
                          <Badge variant="neutral">
                            {labels.formatVoucherSourceType(item.sourceType)}
                          </Badge>
                          <Badge variant={item.codeMode === 'SINGLE_CODE' ? 'primary' : 'neutral'}>
                            {item.codeMode === 'SINGLE_CODE'
                              ? t('vouchers_badge_single_code')
                              : t('vouchers_badge_multi_code')}
                          </Badge>
                        </div>
                        <p className="mt-0.5 font-extrabold text-[#1C1F26]">{item.title}</p>
                        {item.codeMode === 'SINGLE_CODE' &&
                          Boolean(item.singleCode ?? item.singleCodeMasked) && (
                            <InlineVoucherCodeCopyBadge
                              code={item.singleCode}
                              maskedCode={item.singleCodeMasked}
                            />
                          )}
                        <p className="text-[11px] text-[#5B6170]">
                          {formatDateTimeVi(item.validUntil)}
                        </p>
                      </td>
                      <td className="px-2.5 py-3.5">
                        <CoinBadge amount={item.costCoin} size="sm" />
                      </td>
                      <td className="px-2.5 py-3.5 text-xs font-semibold text-[#1C1F26]">
                        <div>
                          {t('vouchers_stock_summary', {
                            available: item.availableQuantity,
                            total: item.totalQuantity,
                          })}
                        </div>
                        <div className="text-[11px] text-[#5B6170]">
                          {t('vouchers_issued_count', { count: item.issuedCount })}
                        </div>
                      </td>
                      <td className="px-2.5 py-3.5">
                        <Badge variant={item.status === 'ACTIVE' ? 'success' : 'neutral'}>
                          {labels.formatVoucherStatus(item.status)}
                        </Badge>
                      </td>
                      <td aria-label={t('common_actions')} className="px-2.5 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<AppIcon name="eye" size={14} />}
                            onClick={() => {
                              void dispatch(fetchAdminVoucherDetail(item.id));
                            }}
                          >
                            {t('common_view_detail')}
                          </Button>
                          {item.codeMode !== 'SINGLE_CODE' && (
                            <Button
                              variant="outline"
                              size="sm"
                              leftIcon={<AppIcon name="plus" size={14} />}
                              onClick={() => {
                                dispatch(clearAdminModuleErrors());
                                setDraftCodesText('');
                                setImportTarget(item);
                              }}
                            >
                              {t('vouchers_import_codes_btn')}
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<AppIcon name="edit" size={14} />}
                            onClick={() => {
                              dispatch(clearAdminModuleErrors());
                              setEditingVoucher(item);
                              setFormOpen(true);
                            }}
                          >
                            {t('common_edit')}
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            leftIcon={<AppIcon name="trash" size={14} />}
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
                          >
                            {t('common_delete')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <AdminPaginationBar
            meta={vouchersState.meta}
            isLoading={vouchersState.status === 'loading'}
            onPageChange={(nextPage) => {
              setPage(nextPage);
            }}
          />
        </div>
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
