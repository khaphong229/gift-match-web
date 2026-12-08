'use client';

/**
 * Hộp thoại Chi tiết kho mã & định mức ưu đãi (`GET /admin/vouchers/:id`),
 * hỗ trợ cả chương trình `SINGLE_CODE` (xem/che/sao chép 1 mã) và `MULTI_CODE`
 * (bộ lọc trạng thái, tìm kiếm, bảng `AdminTable` và phân trang `AdminPagination`).
 */

import { useEffect, useState } from 'react';
import {
  AdminDataCard,
  AdminDetailList,
  AdminPagination,
  AdminSearchInput,
  AdminStatCard,
  AdminStatGrid,
  AdminTable,
} from '@/components/admin';
import type { AdminTableColumn } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Chip, CoinBadge, IconButton, Modal } from '@/components/ui';
import type {
  AdminVoucherItemDto,
  AdminVoucherPoolCodeItemDto,
  AdminVoucherPoolCodeStatus,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { copyPoolCodeSafely } from './InlineVoucherCodeCopyBadge';

type PoolCodeFilterTab = 'ALL' | 'UNUSED' | 'USED' | 'VOIDED';
const POOL_CODES_PAGE_SIZE = 15;

/**
 * Checks whether a pool code item matches the selected usage filter tab.
 *
 * @param item - Pool code record.
 * @param tab - Active filter tab.
 * @returns `true` if the item belongs to `tab`.
 */
const matchesPoolCodeTab = (item: AdminVoucherPoolCodeItemDto, tab: PoolCodeFilterTab): boolean => {
  if (tab === 'UNUSED') {
    return item.status === 'AVAILABLE' && !item.isUsed;
  }
  if (tab === 'USED') {
    return item.isUsed || item.status === 'ISSUED' || item.status === 'REDEEMED';
  }
  if (tab === 'VOIDED') {
    return item.status === 'VOIDED' || item.status === 'EXPIRED';
  }
  return true;
};

/**
 * Checks whether a pool code item matches the free-text search query.
 *
 * @param item - Pool code record.
 * @param normalizedQuery - Lowercase trimmed search query.
 * @returns `true` if matching or when query is empty.
 */
const matchesPoolCodeSearch = (
  item: AdminVoucherPoolCodeItemDto,
  normalizedQuery: string,
): boolean => {
  if (normalizedQuery.length === 0) {
    return true;
  }
  const userToken = item.issuedToUserId === null ? '' : String(item.issuedToUserId);
  const batchToken = (item.sourceBatchRef ?? '').toLowerCase();
  return (
    item.code.toLowerCase().includes(normalizedQuery) ||
    item.maskedCode.toLowerCase().includes(normalizedQuery) ||
    batchToken.includes(normalizedQuery) ||
    userToken.includes(normalizedQuery)
  );
};

/**
 * Renders the usage status badge for an individual pool code row.
 *
 * @param props - Pool code lifecycle `status`.
 * @returns Localized `Badge` component.
 */
const PoolCodeStatusBadge = (props: { status: AdminVoucherPoolCodeStatus }) => {
  if (props.status === 'AVAILABLE') {
    return <Badge variant="success">Chưa sử dụng (Còn kho)</Badge>;
  }
  if (props.status === 'REDEEMED') {
    return <Badge variant="primary">Đã sử dụng (Hoàn tất)</Badge>;
  }
  if (props.status === 'ISSUED') {
    return <Badge variant="warning">Đã sử dụng (Đã cấp mã)</Badge>;
  }
  return <Badge variant="neutral">Đã thu hồi / hết hạn</Badge>;
};

/**
 * Renders the dedicated issued discount code section inside `AdminVoucherDetailModal` for `SINGLE_CODE` vouchers,
 * allowing Admin to view the full code, toggle masking, and copy the discount code with 1 click.
 *
 * @param props - Decrypted `code` and `maskedCode`.
 * @returns Highlighted single-code display & copy card.
 */
const VoucherSingleCodeInspector = (props: { code: string | null; maskedCode: string | null }) => {
  const [showFullCode, setShowFullCode] = useState(true);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const timerId = isCopied
      ? window.setTimeout(() => {
          setIsCopied(false);
        }, 2000)
      : null;
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isCopied]);

  const shownCode =
    showFullCode && props.code ? props.code : (props.maskedCode ?? props.code ?? '—');

  return (
    <div className="flex flex-col gap-3 rounded-gm-tile border border-gm-outline bg-gm-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-gm-ink">Mã giảm giá phát hành</p>
          <p className="mt-0.5 text-xs text-gm-ink-muted">
            Mã ưu đãi dùng chung cho toàn bộ người dùng đổi chương trình này.
          </p>
        </div>
        {props.code && props.maskedCode && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<AppIcon name="eye" size={14} />}
            onClick={() => {
              setShowFullCode((prev) => !prev);
            }}
          >
            {showFullCode ? 'Che bớt mã' : 'Hiện đầy đủ mã'}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gm-outline bg-gm-canvas px-4 py-3">
        <span className="font-mono text-base font-bold tracking-wider text-gm-primary select-all">
          {shownCode}
        </span>
        {props.code && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<AppIcon name={isCopied ? 'check' : 'copy'} size={14} />}
            onClick={async () => {
              setIsCopied(await copyPoolCodeSafely(props.code ?? ''));
            }}
          >
            {isCopied ? 'Đã sao chép' : 'Sao chép mã'}
          </Button>
        )}
      </div>
    </div>
  );
};

/**
 * Renders the interactive warehouse code list (Unused vs Used filter tabs, search, reveal toggle,
 * and pagination) inside `AdminVoucherDetailModal` for `MULTI_CODE` vouchers.
 *
 * @param props - Pool codes array and optional quick-import trigger.
 * @returns Detailed pool-code inspector panel.
 */
const VoucherPoolCodesInspector = (props: {
  poolCodes: readonly AdminVoucherPoolCodeItemDto[];
  onOpenImport?: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<PoolCodeFilterTab>('ALL');
  const [searchText, setSearchText] = useState('');
  const [showFullCode, setShowFullCode] = useState(true);
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const unusedCount = props.poolCodes.filter((item) => matchesPoolCodeTab(item, 'UNUSED')).length;
  const usedCount = props.poolCodes.filter((item) => matchesPoolCodeTab(item, 'USED')).length;
  const voidedCount = props.poolCodes.filter((item) => matchesPoolCodeTab(item, 'VOIDED')).length;

  const normalizedQuery = searchText.trim().toLowerCase();
  const filtered = props.poolCodes.filter(
    (item) => matchesPoolCodeTab(item, activeTab) && matchesPoolCodeSearch(item, normalizedQuery),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / POOL_CODES_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice(
    (safePage - 1) * POOL_CODES_PAGE_SIZE,
    safePage * POOL_CODES_PAGE_SIZE,
  );

  const handleSelectTab = (nextTab: PoolCodeFilterTab) => {
    setActiveTab(nextTab);
    setPage(1);
  };

  useEffect(() => {
    const timerId = copiedId
      ? window.setTimeout(() => {
          setCopiedId(null);
        }, 2000)
      : null;
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [copiedId]);

  const handleCopyItem = async (item: AdminVoucherPoolCodeItemDto) => {
    const ok = await copyPoolCodeSafely(item.code);
    if (ok) {
      setCopiedId(item.id);
    }
  };

  const filterTabs: { key: PoolCodeFilterTab; label: string; visible: boolean }[] = [
    { key: 'ALL', label: `Tất cả (${props.poolCodes.length})`, visible: true },
    { key: 'UNUSED', label: `Chưa sử dụng (${unusedCount})`, visible: true },
    { key: 'USED', label: `Đã sử dụng (${usedCount})`, visible: true },
    {
      key: 'VOIDED',
      label: `Đã thu hồi / hết hạn (${voidedCount})`,
      visible: voidedCount > 0,
    },
  ];

  const poolColumns: AdminTableColumn<AdminVoucherPoolCodeItemDto>[] = [
    {
      key: 'code',
      header: 'Mã ưu đãi',
      render: (item) => {
        const shownCode = showFullCode ? item.code : item.maskedCode;
        const isCopied = copiedId === item.id;
        return (
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold tracking-wider text-gm-ink">
                {shownCode}
              </span>
              <IconButton
                icon={isCopied ? 'check' : 'copy'}
                variant={isCopied ? 'success' : 'neutral'}
                size="sm"
                label={isCopied ? 'Đã chép' : 'Sao chép'}
                onClick={() => {
                  void handleCopyItem(item);
                }}
              />
            </div>
            {item.sourceBatchRef && (
              <p className="mt-0.5 text-xs text-gm-ink-muted">{`Lô: ${item.sourceBatchRef}`}</p>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái sử dụng',
      className: 'whitespace-nowrap',
      render: (item) => <PoolCodeStatusBadge status={item.status} />,
    },
    {
      key: 'recipient',
      header: 'Người nhận & kênh',
      render: (item) => {
        if (item.issuedToUserId === null) {
          return <span className="text-xs text-gm-ink-muted">Chưa cấp phát</span>;
        }
        const channelLabel = item.channel === 'LUCKY_SPIN' ? 'Vòng quay may mắn' : 'Đổi bằng xu';
        return (
          <div className="text-xs">
            <p className="font-semibold text-gm-ink">User #{item.issuedToUserId}</p>
            <p className="text-gm-ink-muted">{channelLabel}</p>
          </div>
        );
      },
    },
    {
      key: 'timestamp',
      header: 'Thời điểm',
      className: 'whitespace-nowrap',
      render: (item) => (
        <span className="text-xs font-medium text-gm-ink-muted">
          {formatDateTimeVi(item.redeemedAt ?? item.issuedAt ?? item.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <AdminDataCard
      toolbar={
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-gm-ink">Danh sách chi tiết mã ưu đãi trong kho</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<AppIcon name="eye" size={14} />}
                onClick={() => {
                  setShowFullCode((prev) => !prev);
                }}
              >
                {showFullCode ? 'Che bớt mã' : 'Hiện đầy đủ mã'}
              </Button>
              {props.onOpenImport && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<AppIcon name="plus" size={14} />}
                  onClick={props.onOpenImport}
                >
                  Nhập / sinh thêm mã
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs
                .filter((tab) => tab.visible)
                .map((tab) => (
                  <Chip
                    key={tab.key}
                    isSelected={activeTab === tab.key}
                    onClick={() => {
                      handleSelectTab(tab.key);
                    }}
                  >
                    {tab.label}
                  </Chip>
                ))}
            </div>

            <AdminSearchInput
              value={searchText}
              placeholder="Tìm theo mã ưu đãi, lô nhập hoặc ID người dùng..."
              ariaLabel="Tìm mã ưu đãi trong kho"
              onChange={(value) => {
                setSearchText(value);
                setPage(1);
              }}
            />
          </div>
        </div>
      }
      footer={
        filtered.length > POOL_CODES_PAGE_SIZE ? (
          <AdminPagination
            page={safePage}
            hasNext={safePage < totalPages}
            total={filtered.length}
            totalPages={totalPages}
            pageSize={POOL_CODES_PAGE_SIZE}
            itemCount={pagedItems.length}
            onPageChange={setPage}
          />
        ) : undefined
      }
    >
      <AdminTable
        columns={poolColumns}
        rows={pagedItems}
        getRowKey={(item) => item.id}
        emptyTitle={
          props.poolCodes.length === 0
            ? 'Kho chưa có mã ưu đãi nào được nhập.'
            : 'Không có mã nào khớp bộ lọc hiện tại.'
        }
      />
    </AdminDataCard>
  );
};

/**
 * Renders the Voucher Pool Detail modal (`GET /admin/vouchers/:id`).
 *
 * @param props - Detailed voucher DTO, optional quick-import trigger, and close handler.
 * @returns Voucher detail modal.
 */
export const AdminVoucherDetailModal = (props: {
  voucher: AdminVoucherItemDto | null;
  onOpenImport?: (voucher: AdminVoucherItemDto) => void;
  onClose: () => void;
}) => {
  const labels = useAdminBillingLabels();
  const v = props.voucher;

  return (
    <Modal
      isOpen={Boolean(v)}
      size="xl"
      onClose={props.onClose}
      title="Chi tiết kho mã & định mức ưu đãi"
      subtitle={v ? `${v.codePrefix} — ${v.title}` : ''}
    >
      {v && (
        <div className="flex flex-col gap-4">
          <AdminStatGrid columns={4}>
            <AdminStatCard
              label="Mã sẵn sàng trong kho"
              value={v.availablePoolCodes}
              tone="primary"
            />
            <AdminStatCard label="Mã đã gán" value={v.assignedPoolCodes} tone="neutral" />
            <AdminStatCard label="Tổng mã đã nhập" value={v.totalPoolCodes} tone="neutral" />
            <AdminStatCard label="Hạn ngạch còn lại" value={v.remainingQuota} tone="warning" />
          </AdminStatGrid>

          <AdminDetailList
            title="Thông tin chương trình ưu đãi"
            fields={[
              {
                label: 'Giá đổi (xu)',
                value: <CoinBadge amount={v.costCoin} size="sm" />,
              },
              {
                label: 'Hiệu lực từ',
                value: formatDateTimeVi(v.validFrom),
              },
              {
                label: 'Hết hạn lúc',
                value: formatDateTimeVi(v.validUntil),
              },
              {
                label: 'Nguồn phát hành',
                value: (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">{labels.formatVoucherSourceType(v.sourceType)}</Badge>
                    <Badge variant={v.codeMode === 'SINGLE_CODE' ? 'primary' : 'neutral'}>
                      {v.codeMode === 'SINGLE_CODE' ? '1 mã duy nhất' : 'Kho nhiều mã'}
                    </Badge>
                  </div>
                ),
              },
              {
                label: 'Loại ưu đãi',
                value: `${labels.formatVoucherDiscountType(v.benefit.discountType)}: ${v.benefit.discountValue}`,
              },
              {
                label: 'Phiên bản',
                value: <span className="font-mono">v{v.version}</span>,
              },
            ]}
          />

          {v.codeMode === 'SINGLE_CODE' && (
            <VoucherSingleCodeInspector
              key={`single-insp-${v.id}-${v.version}`}
              code={v.singleCode}
              maskedCode={v.singleCodeMasked}
            />
          )}

          {v.codeMode === 'MULTI_CODE' && (
            <VoucherPoolCodesInspector
              key={`pool-insp-${v.id}-${v.version}`}
              poolCodes={v.poolCodes}
              onOpenImport={
                props.onOpenImport
                  ? () => {
                      props.onOpenImport?.(v);
                    }
                  : undefined
              }
            />
          )}
        </div>
      )}
    </Modal>
  );
};
