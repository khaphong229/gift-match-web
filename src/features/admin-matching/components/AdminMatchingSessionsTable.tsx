'use client';

import { useMemo, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  AdminConfirmDialog,
  AdminDataCard,
  AdminDetailList,
  AdminPagination,
  AdminSearchInput,
  AdminTable,
  AdminToolbar,
} from '@/components/admin';
import { CheckIcon } from '@/components/icons';
import { Badge, Button, IconButton, Modal } from '@/components/ui';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { AdminMatchingSession } from '../types';

type AdminMatchingSessionsTableProps = {
  sessions: AdminMatchingSession[];
  total: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onRefresh: () => void;
  isLoading?: boolean;
};

type StatusFilterValue = 'ALL' | 'COMPLETED' | 'PENDING' | 'FAILED_COMPENSATED';

const PAGE_LIMIT = 10;

const OCCASION_NAMES: Record<string, string> = {
  'sinh-nhat': 'Sinh nhật',
  '8-3': '8/3 Quốc tế Phụ nữ',
  '20-10': '20/10 Phụ nữ VN',
  '20-11': '20/11 Nhà giáo VN',
  tet: 'Tết Nguyên Đán',
  'ky-niem': 'Kỷ niệm',
  valentine: 'Valentine 14/2',
  'giang-sinh': 'Giáng sinh (Noel)',
  'tan-gia': 'Tân gia',
  'dam-cuoi': 'Đám cưới',
  'tot-nghiep': 'Tốt nghiệp',
  'ngay-cua-me': 'Ngày của Mẹ',
  'ngay-cua-cha': 'Ngày của Cha',
  khac: 'Khác',
  other: 'Khác',
};

const RELATIONSHIP_LABELS: Record<string, string> = {
  mother: 'Mẹ',
  father: 'Bố',
  parent: 'Bố mẹ',
  lover: 'Người yêu',
  friend: 'Bạn bè',
  colleague: 'Đồng nghiệp',
  boss: 'Sếp',
  partner: 'Đối tác',
  child: 'Bé yêu',
  teacher: 'Thầy cô',
  other: 'Khác',
};

const STATUS_OPTIONS: { value: StatusFilterValue; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'COMPLETED', label: 'Hoàn tất' },
  { value: 'PENDING', label: 'Đang xử lý' },
  { value: 'FAILED_COMPENSATED', label: 'Bồi hoàn' },
];

const STATUS_BADGE_MAP: Record<
  AdminMatchingSession['status'],
  { label: string; variant: 'success' | 'warning' | 'error' }
> = {
  COMPLETED: { label: 'Hoàn tất', variant: 'success' },
  PENDING: { label: 'Đang xử lý', variant: 'warning' },
  FAILED_COMPENSATED: { label: 'Bồi hoàn', variant: 'error' },
};

const formatDateTime = (isoDate: string): string =>
  new Date(isoDate).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const AdminMatchingSessionsTable = ({
  sessions,
  total,
  currentPage,
  onPageChange,
  onDeleteSession,
  isLoading,
}: AdminMatchingSessionsTableProps) => {
  const [selectedSession, setSelectedSession] = useState<AdminMatchingSession | null>(null);
  const [pendingDeleteSession, setPendingDeleteSession] = useState<AdminMatchingSession | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('ALL');

  const filteredSessions = useMemo(
    () =>
      sessions.filter((s) => {
        const keyword = searchTerm.trim().toLowerCase();
        const matchesSearch =
          keyword.length === 0 ||
          s.id.toLowerCase().includes(keyword) ||
          (s.relationship ?? '').toLowerCase().includes(keyword) ||
          (s.occasionSlug ?? '').toLowerCase().includes(keyword);

        const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [sessions, searchTerm, statusFilter],
  );

  const handleConfirmDelete = async () => {
    if (!pendingDeleteSession) {
      return;
    }
    const targetId = pendingDeleteSession.id;
    setIsDeleting(true);
    try {
      await onDeleteSession(targetId);
      setPendingDeleteSession(null);
      if (selectedSession?.id === targetId) {
        setSelectedSession(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const columns: AdminTableColumn<AdminMatchingSession>[] = [
    {
      key: 'id',
      header: 'Mã phiên',
      render: (session) => (
        <span
          title={session.id}
          className="inline-block rounded-md border border-gm-outline bg-gm-canvas px-2 py-0.5 font-mono text-xs font-semibold text-gm-primary-ink"
        >
          #{session.id.slice(0, 8)}
        </span>
      ),
    },
    {
      key: 'target',
      header: 'Đối tượng & Dịp tặng',
      render: (session) => {
        const relKey = (session.relationship ?? '').toLowerCase();
        const occKey = (session.occasionSlug ?? '').toLowerCase();
        const relLabel = RELATIONSHIP_LABELS[relKey] ?? session.relationship ?? 'Chưa rõ';
        const occasion = OCCASION_NAMES[occKey] ?? session.occasionSlug ?? 'Dịp chung';
        return (
          <div>
            <div className="font-semibold text-gm-ink">{relLabel}</div>
            <div className="text-xs text-gm-ink-muted">{occasion}</div>
          </div>
        );
      },
    },
    {
      key: 'budget',
      header: 'Ngân sách',
      render: (session) => (
        <div className="tabular-nums">
          <div className="font-semibold text-gm-ink">{formatCurrencyVnd(session.budgetMax)}</div>
          <div className="text-xs text-gm-ink-muted">Từ {formatCurrencyVnd(session.budgetMin)}</div>
        </div>
      ),
    },
    {
      key: 'recommendation',
      header: 'Quà gợi ý hàng đầu',
      className: 'min-w-[220px]',
      render: (session) => {
        const topGift = session.recommendations?.[0];
        if (!topGift) {
          return <span className="text-xs text-gm-ink-muted">Chưa có kết quả</span>;
        }
        return (
          <div className="max-w-xs space-y-1">
            <div className="truncate font-semibold text-gm-ink" title={topGift.productName}>
              {topGift.productName}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-gm-ink-secondary tabular-nums">
                {formatCurrencyVnd(topGift.price)}
              </span>
              <Badge variant="score">{topGift.matchScore.toFixed(1)}/10</Badge>
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (session) => {
        const statusInfo = STATUS_BADGE_MAP[session.status];
        return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
      },
    },
    {
      key: 'createdAt',
      header: 'Thời gian',
      render: (session) => (
        <span className="text-xs text-gm-ink-muted tabular-nums">
          {formatDateTime(session.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (session) => (
        <div className="flex items-center justify-end gap-1.5">
          <IconButton
            icon="eye"
            label={`Xem chi tiết phiên ${session.id.slice(0, 8)}`}
            variant="neutral"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedSession(session);
            }}
          />
          <IconButton
            icon="trash"
            label={`Xóa phiên ${session.id.slice(0, 8)}`}
            variant="danger"
            onClick={(e) => {
              e.stopPropagation();
              setPendingDeleteSession(session);
            }}
          />
        </div>
      ),
    },
  ];

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));
  const hasNext = currentPage < totalPages;

  return (
    <>
      <AdminDataCard
        toolbar={
          <AdminToolbar
            trailing={
              <div className="flex flex-wrap items-center gap-2.5">
                <AdminSearchInput
                  value={searchTerm}
                  onChange={setSearchTerm}
                  placeholder="Tìm theo mã phiên, đối tượng, dịp..."
                  ariaLabel="Tìm phiên gợi ý"
                />
                <Badge variant="neutral">{total.toLocaleString('vi-VN')} phiên</Badge>
              </div>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = statusFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                    }}
                    className={`inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full border px-[14px] text-xs whitespace-nowrap transition-colors sm:h-[34px] sm:min-h-0 ${
                      isSelected
                        ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                        : 'border-gm-outline bg-gm-surface font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </AdminToolbar>
        }
        footer={
          <AdminPagination
            page={currentPage}
            total={total}
            totalPages={totalPages}
            pageSize={PAGE_LIMIT}
            itemCount={filteredSessions.length}
            hasNext={hasNext}
            onPageChange={onPageChange}
            isLoading={isLoading}
          />
        }
      >
        <AdminTable
          columns={columns}
          rows={filteredSessions}
          getRowKey={(session) => session.id}
          isLoading={isLoading}
          onRowClick={(session) => {
            setSelectedSession(session);
          }}
          emptyTitle="Không tìm thấy phiên gợi ý phù hợp"
          emptyDescription="Thử xóa bộ lọc tìm kiếm hoặc làm mới dữ liệu để xem các phiên gần đây."
          emptyActionLabel={searchTerm || statusFilter !== 'ALL' ? 'Đặt lại bộ lọc' : undefined}
          onEmptyAction={() => {
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
        />
      </AdminDataCard>

      {/* Modal Chi tiết phiên Matching */}
      <Modal
        isOpen={Boolean(selectedSession)}
        onClose={() => {
          setSelectedSession(null);
        }}
        size="lg"
        title={selectedSession ? `Chi tiết phiên #${selectedSession.id.slice(0, 8)}` : undefined}
        subtitle={selectedSession ? `Mã đầy đủ: ${selectedSession.id}` : undefined}
        footer={
          selectedSession ? (
            <div className="flex items-center justify-between gap-3">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setPendingDeleteSession(selectedSession);
                }}
              >
                Xóa phiên này
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedSession(null);
                }}
              >
                Đóng
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedSession && (
          <div className="space-y-6">
            <AdminDetailList
              title="Thông tin phiên tìm quà"
              fields={[
                {
                  label: 'Trạng thái',
                  value: (() => {
                    const info = STATUS_BADGE_MAP[selectedSession.status];
                    return <Badge variant={info.variant}>{info.label}</Badge>;
                  })(),
                },
                {
                  label: 'Đối tượng nhận',
                  value:
                    RELATIONSHIP_LABELS[(selectedSession.relationship ?? '').toLowerCase()] ??
                    selectedSession.relationship ??
                    'Chưa rõ',
                },
                {
                  label: 'Dịp tặng',
                  value:
                    OCCASION_NAMES[(selectedSession.occasionSlug ?? '').toLowerCase()] ??
                    selectedSession.occasionSlug ??
                    'Dịp chung',
                },
                {
                  label: 'Khoảng ngân sách',
                  value: `${formatCurrencyVnd(selectedSession.budgetMin)} – ${formatCurrencyVnd(selectedSession.budgetMax)}`,
                },
                {
                  label: 'Thông điệp ý nghĩa',
                  value:
                    selectedSession.meaningSlugs && selectedSession.meaningSlugs.length > 0
                      ? selectedSession.meaningSlugs.join(', ')
                      : 'Theo gợi ý mặc định',
                },
                {
                  label: 'Thời gian tạo',
                  value: formatDateTime(selectedSession.createdAt),
                },
              ]}
            />

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-gm-ink-muted">
                  Danh sách quà được xếp hạng ({selectedSession.recommendations?.length ?? 0} món)
                </h3>
                <Badge variant="primary">Sắp xếp theo độ phù hợp</Badge>
              </div>

              {selectedSession.recommendations && selectedSession.recommendations.length > 0 ? (
                <div className="space-y-3">
                  {selectedSession.recommendations.map((rec, idx) => (
                    <div
                      key={rec.id || idx}
                      className="flex items-start gap-3.5 rounded-gm-card border border-gm-outline bg-gm-canvas p-4"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gm-primary font-mono text-xs font-bold text-white tabular-nums">
                        {rec.rankOrder ?? idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-gm-ink">{rec.productName}</span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="score">{rec.matchScore.toFixed(1)}/10</Badge>
                            <Badge variant="neutral">Tầng {rec.tierMatched}</Badge>
                          </div>
                        </div>
                        <div className="text-xs font-semibold text-gm-ink-secondary tabular-nums">
                          {formatCurrencyVnd(rec.price)}
                        </div>
                        {rec.meaningStatement && (
                          <p className="rounded-gm-tile border border-gm-outline bg-gm-primary-soft/60 px-3 py-2 font-serif text-xs text-gm-ink italic">
                            &ldquo;{rec.meaningStatement}&rdquo;
                          </p>
                        )}
                        {rec.matchReasons && rec.matchReasons.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {rec.matchReasons.map((reason) => (
                              <span
                                key={reason}
                                className="inline-flex items-center gap-1 rounded-full border border-gm-outline bg-gm-surface px-2.5 py-0.5 text-[11px] font-medium text-gm-ink-secondary"
                              >
                                <CheckIcon size={11} className="text-gm-primary" />
                                {reason}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-gm-card border border-gm-outline bg-gm-canvas py-6 text-center text-xs text-gm-ink-muted">
                  Không có sản phẩm nào được ghi nhận trong phiên này.
                </p>
              )}
            </section>
          </div>
        )}
      </Modal>

      {/* Dialog xác nhận xóa phiên */}
      <AdminConfirmDialog
        isOpen={Boolean(pendingDeleteSession)}
        title="Xóa phiên gợi ý?"
        subtitle={
          pendingDeleteSession ? `Mã phiên: #${pendingDeleteSession.id.slice(0, 8)}` : undefined
        }
        description="Hành động này sẽ xóa vĩnh viễn lịch sử phiên gợi ý và danh sách sản phẩm đã xếp hạng khỏi hệ thống."
        confirmLabel="Xóa phiên"
        cancelLabel="Hủy"
        tone="danger"
        isSubmitting={isDeleting}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        onCancel={() => {
          setPendingDeleteSession(null);
        }}
      />
    </>
  );
};
