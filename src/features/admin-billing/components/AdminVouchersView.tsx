'use client';

/**
 * MỤC 6 — Màn hình Quản lý Kho Voucher & Lịch sử sử dụng (`/admin/vouchers`):
 * - Tab 1: Quản lý chương trình voucher (`GET / POST / PATCH / DELETE /admin/vouchers`) + nhập kho mã hàng loạt.
 * - Tab 2: Tra cứu lịch sử đổi & sử dụng voucher của User (`GET /admin/voucher-redemptions`, Read-Only, chỉ hiện `maskedCode`).
 */

import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  CoinBadge,
  EmptyState,
  IconButton,
  SearchInput,
  Toast,
} from '@/components/ui';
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
  AdminVoucherRedemptionStatus,
  AdminVoucherStatus,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { parseOptionalFormInt, trimToUndefined } from '../utils/adminFormParsers';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import {
  AdminVoucherDetailModal,
  AdminVoucherFormModal,
  AdminVoucherImportCodesModal,
  InlineVoucherCodeCopyBadge,
} from './AdminVoucherModals';
import { AdminBillingShell } from './shared/AdminBillingShell';
import { AdminPaginationBar } from './shared/AdminPaginationBar';
import {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_GROUP_CLASS,
  ADMIN_FILTER_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_WRAP_CLASS,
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

  return (
    <AdminDataCard
      toolbar={
        <div className={ADMIN_FILTER_BAR_CLASS}>
          <div className={ADMIN_FILTER_SEARCH_WRAP_CLASS}>
            <SearchInput
              value={redSearch}
              placeholder="Tìm theo mã đã che hoặc tên chương trình..."
              className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
              onChange={(e) => {
                setRedPage(1);
                setRedSearch(e.target.value);
              }}
              onSubmit={() => {
                setRedPage(1);
                void dispatch(fetchAdminVoucherRedemptions(buildRedemptionsQuery(1)));
              }}
            />
          </div>

          <div className={ADMIN_FILTER_GROUP_CLASS}>
            <input
              type="text"
              aria-label="Mã chương trình ưu đãi"
              value={redVoucherId}
              onChange={(e) => {
                setRedPage(1);
                setRedVoucherId(e.target.value);
              }}
              placeholder="Mã chương trình ưu đãi"
              className={ADMIN_FILTER_INPUT_CLASS}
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
              className={ADMIN_FILTER_INPUT_CLASS}
            />

            <select
              value={redStatus}
              aria-label="Trạng thái"
              onChange={(e) => {
                const v = e.target.value;
                setRedPage(1);
                if (v === 'ISSUED' || v === 'USED' || v === 'EXPIRED' || v === 'REVOKED') {
                  setRedStatus(v);
                } else {
                  setRedStatus('ALL');
                }
              }}
              className={ADMIN_FILTER_SELECT_CLASS}
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="ISSUED">Đã cấp mã</option>
              <option value="USED">Đã sử dụng</option>
              <option value="EXPIRED">Hết hạn</option>
              <option value="REVOKED">Đã thu hồi</option>
            </select>
          </div>
        </div>
      }
      footer={
        <AdminPaginationBar
          meta={vouchersState.redemptionsMeta}
          isLoading={vouchersState.redemptionsStatus === 'loading'}
          onPageChange={(nextPage) => {
            setRedPage(nextPage);
          }}
        />
      }
    >
      {vouchersState.redemptionsStatus !== 'loading' && vouchersState.redemptions.length === 0 && (
        <AdminTableStateBox>
          <EmptyState
            mascotVariant="empty"
            mascotSize={90}
            title="Chưa có lịch sử đổi ưu đãi"
            description="Chưa có lượt đổi mã ưu đãi nào khớp điều kiện lọc."
          />
        </AdminTableStateBox>
      )}

      {vouchersState.redemptions.length > 0 && (
        <AdminTableScroll>
          <table className={ADMIN_TABLE_CLASS}>
            <thead>
              <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                <th className={ADMIN_TABLE_TH_CLASS}>Mã đã che</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Người dùng</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Chương trình ưu đãi</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Giá đổi (xu)</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Trạng thái</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Thời điểm đổi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {vouchersState.redemptions.map((red) => (
                <tr key={red.id} className="hover:bg-[#FCF9F2]/60">
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-extrabold whitespace-nowrap text-[#23272D]`}
                  >
                    {red.maskedCode}
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} min-w-44`}>
                    <AdminEnrichedUserCell
                      userId={red.userId}
                      user={red.user}
                      userFullName={red.userFullName}
                      userEmail={red.userEmail}
                    />
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} min-w-48`}>
                    <div className="text-xs font-extrabold text-[#23272D]">{red.title}</div>
                    <div className="text-[11px] text-[#7D828A]">
                      {labels.formatVoucherSourceType(red.source)}
                    </div>
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                    <CoinBadge amount={red.costCoin} size="sm" />
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                    <Badge variant={red.status === 'USED' ? 'success' : 'neutral'}>
                      {labels.formatRedemptionStatus(red.status)}
                    </Badge>
                  </td>
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} text-xs font-medium whitespace-nowrap text-[#7D828A]`}
                  >
                    {formatDateTimeVi(red.redeemedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableScroll>
      )}
    </AdminDataCard>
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
        <Button
          variant={activeTab === 'vouchers' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            setActiveTab('vouchers');
          }}
        >
          Danh sách chương trình ưu đãi
        </Button>
        <Button
          variant={activeTab === 'redemptions' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            setActiveTab('redemptions');
          }}
        >
          Lịch sử người dùng đổi & dùng (chỉ đọc)
        </Button>
      </div>

      <Toast
        isOpen={vouchersState.lastImportedCount !== null && activeTab === 'vouchers'}
        variant="success"
        title="Hoàn tất nhập mã ưu đãi"
        message={`Đã nạp thành công ${vouchersState.lastImportedCount ?? 0} mã ưu đãi hợp lệ vào kho.`}
        onClose={() => {
          dispatch(clearAdminVoucherImportFeedback());
        }}
      />

      <Toast
        isOpen={Boolean(vouchersState.error) && activeTab === 'vouchers'}
        variant="error"
        title="Thao tác không thành công"
        message={vouchersState.error ?? ''}
        onClose={() => {
          dispatch(clearAdminListErrors());
        }}
      />

      {activeTab === 'vouchers' && (
        <AdminDataCard
          toolbar={
            <div className={ADMIN_FILTER_BAR_CLASS}>
              <div className={ADMIN_FILTER_SEARCH_WRAP_CLASS}>
                <SearchInput
                  value={search}
                  placeholder="Tìm theo tiền tố mã hoặc tên chương trình..."
                  className={ADMIN_FILTER_SEARCH_INPUT_CLASS}
                  onChange={(e) => {
                    setPage(1);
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

              <div className={ADMIN_FILTER_GROUP_CLASS}>
                <select
                  value={statusFilter}
                  aria-label="Trạng thái"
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
                  className={ADMIN_FILTER_SELECT_CLASS}
                >
                  <option value="ALL">Mọi trạng thái</option>
                  <option value="ACTIVE">Đang hoạt động</option>
                  <option value="DRAFT">Bản nháp</option>
                  <option value="PAUSED">Tạm dừng</option>
                  <option value="EXPIRED">Hết hạn</option>
                  <option value="DEPLETED">Hết mã</option>
                  <option value="ARCHIVED">Đã lưu trữ</option>
                </select>

                <select
                  value={sourceFilter}
                  aria-label="Nguồn phát hành"
                  onChange={(e) => {
                    const v = e.target.value;
                    setPage(1);
                    setSourceFilter(v === 'INTERNAL' || v === 'THIRD_PARTY' ? v : 'ALL');
                  }}
                  className={ADMIN_FILTER_SELECT_CLASS}
                >
                  <option value="ALL">Mọi nguồn phát hành</option>
                  <option value="INTERNAL">Nội bộ hệ thống</option>
                  <option value="THIRD_PARTY">Đối tác bên thứ ba</option>
                </select>
              </div>
            </div>
          }
          footer={
            <AdminPaginationBar
              meta={vouchersState.meta}
              isLoading={vouchersState.status === 'loading'}
              onPageChange={(nextPage) => {
                setPage(nextPage);
              }}
            />
          }
        >
          {vouchersState.status !== 'loading' && vouchersState.items.length === 0 && (
            <AdminTableStateBox>
              <EmptyState
                mascotVariant="empty"
                mascotSize={90}
                title="Chưa có chương trình ưu đãi"
                description="Tạo chương trình ưu đãi nội bộ hoặc đối tác thứ ba để người dùng đổi bằng xu thưởng."
              />
            </AdminTableStateBox>
          )}

          {vouchersState.items.length > 0 && (
            <AdminTableScroll>
              <table className={ADMIN_TABLE_CLASS}>
                <thead>
                  <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                    <th className={ADMIN_TABLE_TH_CLASS}>Chương trình ưu đãi</th>
                    <th className={ADMIN_TABLE_TH_CLASS}>Giá đổi (xu)</th>
                    <th className={ADMIN_TABLE_TH_CLASS}>Tồn kho & lượt cấp</th>
                    <th className={ADMIN_TABLE_TH_CLASS}>Trạng thái</th>
                    <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE6DA]">
                  {vouchersState.items.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FCF9F2]/60">
                      <td className={`${ADMIN_TABLE_TD_CLASS} min-w-64`}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-extrabold text-[#EF6B5B]">
                            {item.codePrefix}
                          </span>
                          <Badge variant="neutral">
                            {labels.formatVoucherSourceType(item.sourceType)}
                          </Badge>
                          <Badge variant={item.codeMode === 'SINGLE_CODE' ? 'primary' : 'neutral'}>
                            {item.codeMode === 'SINGLE_CODE' ? '1 mã duy nhất' : 'Kho nhiều mã'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 font-extrabold text-[#23272D]">{item.title}</p>
                        {item.codeMode === 'SINGLE_CODE' &&
                          Boolean(item.singleCode ?? item.singleCodeMasked) && (
                            <InlineVoucherCodeCopyBadge
                              code={item.singleCode}
                              maskedCode={item.singleCodeMasked}
                            />
                          )}
                        <p className="text-[11px] text-[#7D828A]">
                          {formatDateTimeVi(item.validUntil)}
                        </p>
                      </td>
                      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                        <CoinBadge amount={item.costCoin} size="sm" />
                      </td>
                      <td
                        className={`${ADMIN_TABLE_TD_CLASS} text-xs font-semibold whitespace-nowrap text-[#23272D]`}
                      >
                        <div>{`Khả dụng: ${item.availableQuantity}/${item.totalQuantity}`}</div>
                        <div className="text-[11px] text-[#7D828A]">
                          {`Đã cấp: ${item.issuedCount}`}
                        </div>
                      </td>
                      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
                        <Badge variant={item.status === 'ACTIVE' ? 'success' : 'neutral'}>
                          {labels.formatVoucherStatus(item.status)}
                        </Badge>
                      </td>
                      <td
                        aria-label="Thao tác"
                        className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}
                      >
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AdminTableScroll>
          )}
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
