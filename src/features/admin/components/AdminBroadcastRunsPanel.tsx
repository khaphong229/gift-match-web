'use client';

import React, { useEffect, useState } from 'react';
import { CloseIcon, SearchIcon, TrashIcon } from '@/components/icons';
import {
  deleteBroadcastRun,
  fetchBroadcastRecipients,
  fetchBroadcastRuns,
  resendNotification,
} from '../services/adminNotificationApi';
import type {
  BroadcastCampaign,
  BroadcastDeliveryChannel,
  BroadcastRecipientChannelCell,
  BroadcastRecipientItem,
  BroadcastRecipientStatusFilter,
  BroadcastRunItem,
  BroadcastRunStatus,
  BroadcastRunsResponse,
  BroadcastSummary,
} from '../types/notificationLog';
import { ConfirmDeleteButton } from './ConfirmDeleteButton';

type FeedbackHandler = (feedback: { type: 'success' | 'error'; message: string }) => void;

const DELIVERY_CHANNELS: { id: BroadcastDeliveryChannel; label: string }[] = [
  { id: 'IN_APP', label: 'In-App' },
  { id: 'EMAIL', label: 'Email' },
  { id: 'WEB_PUSH', label: 'Web Push' },
];

const RUN_STATUS_BADGE: Record<BroadcastRunStatus, { label: string; className: string }> = {
  IN_PROGRESS: { label: 'Đang chạy', className: 'bg-[#E2F3EE] text-[#0D7A5F]' },
  UPCOMING: { label: 'Sắp tới', className: 'bg-[#EFF6FF] text-[#1D4ED8]' },
  COMPLETED: { label: 'Đã xong', className: 'bg-[#F4F4F5] text-[#3F3F46]' },
};

const CELL_STATUS_CLASS: Record<BroadcastRecipientChannelCell['status'], string> = {
  SENT: 'bg-[#E2F3EE] text-[#0D7A5F]',
  SENT_WITH_FALLBACK: 'bg-[#FEF7E6] text-[#A46700]',
  FAILED: 'bg-[#FDEEEB] text-[#D9381E]',
  PENDING: 'bg-[#EFF6FF] text-[#1D4ED8]',
};

const CELL_STATUS_LABEL: Record<BroadcastRecipientChannelCell['status'], string> = {
  SENT: 'SENT',
  SENT_WITH_FALLBACK: 'FALLBACK',
  FAILED: 'FAILED',
  PENDING: 'PENDING',
};

const RECIPIENTS_PAGE_SIZE = 20;

const formatCount = (n: number): string => n.toLocaleString('vi-VN');

const formatShortDate = (dateStr: string): string => {
  const parts = dateStr.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
};

const formatFullDate = (dateStr: string): string => {
  const parts = dateStr.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
};

const formatDayLabel = (daysBefore: number): string =>
  daysBefore === 0 ? 'Đúng ngày' : `D-${daysBefore}`;

const formatDateTime = (iso: string | null): string => {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('vi-VN');
};

const getDayChipClass = (day: BroadcastRunItem['days'][number]): string => {
  if (day.isToday) {
    return 'border-[#0D7A5F] bg-[#0D7A5F] text-white';
  }
  if (day.isPast) {
    return 'border-[#C8EADE] bg-[#E8F5F1] text-[#0D7A5F]';
  }
  return 'border-dashed border-[#D5D0C5] bg-white text-[#71717A]';
};

const BroadcastSummaryStrip: React.FC<{ summary: BroadcastSummary }> = (props) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <div className="rounded-2xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#71717A]">Tổng người dùng</div>
      <div className="mt-1 text-3xl font-extrabold text-[#1C1F26]">
        {formatCount(props.summary.totalUsers)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#C8EADE] bg-[#E8F5F1] p-5">
      <div className="text-xs font-medium text-[#52786B]">Bật nhắc điểm danh</div>
      <div className="mt-1 text-3xl font-extrabold text-[#0D7A5F]">
        {formatCount(props.summary.checkinEnabledUsers)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#FBE5B5] bg-[#FEF7E6] p-5">
      <div className="text-xs font-medium text-[#8B6B23]">Bật nhắc ngày lễ</div>
      <div className="mt-1 text-3xl font-extrabold text-[#A46700]">
        {formatCount(props.summary.holidayEnabledUsers)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5">
      <div className="text-xs font-medium text-[#1E40AF]">Đợt đang chạy / sắp tới</div>
      <div className="mt-1 text-3xl font-extrabold text-[#1D4ED8]">
        {props.summary.inProgressRuns} / {props.summary.upcomingRuns}
      </div>
    </div>
  </div>
);

type BroadcastRunCardProps = {
  run: BroadcastRunItem;
  isDeleting: boolean;
  onViewRecipients: () => void;
  onDelete: () => void;
};

const BroadcastRunCard: React.FC<BroadcastRunCardProps> = (props) => {
  const badge = RUN_STATUS_BADGE[props.run.status];
  const percent =
    props.run.targetUsers > 0
      ? Math.min(100, Math.round((props.run.reachedUsers / props.run.targetUsers) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold tracking-wider text-[#0D7A5F] uppercase">
            {props.run.campaign === 'DAILY_CHECKIN' ? 'Nhắc điểm danh' : 'Ngày lễ'}
          </div>
          <h3 className="text-sm font-bold text-[#1C1F26]">{props.run.title}</h3>
          <p className="mt-0.5 text-[11px] text-[#71717A]">{props.run.scheduleText}</p>
        </div>
        <span
          className={`shrink-0 rounded-md px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
        >
          {badge.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <span className="text-[#71717A]">Lần gửi tiếp theo: </span>
          <span className="font-semibold text-[#2563EB]">{props.run.nextSendAtText ?? '—'}</span>
        </div>
        <div>
          <span className="text-[#71717A]">Gửi gần nhất: </span>
          <span className="font-semibold text-[#1C1F26]">
            {formatDateTime(props.run.lastSentAt)}
          </span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#1C1F26]">
            Đã nhận: {formatCount(props.run.reachedUsers)} / {formatCount(props.run.targetUsers)}{' '}
            người ({percent}%)
          </span>
          <span
            className={
              props.run.failedUsers > 0 ? 'font-bold text-[#D9381E]' : 'font-medium text-[#71717A]'
            }
          >
            {formatCount(props.run.failedUsers)} người lỗi
          </span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#F0ECE1]">
          <div className="h-full rounded-full bg-[#0D7A5F]" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-1 text-[10px] text-[#71717A]">
          {formatCount(props.run.totalDeliveries)} lượt gửi · {props.run.recipientHint}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {DELIVERY_CHANNELS.map((ch) => {
          const stats = props.run.channels[ch.id] ?? {
            sent: 0,
            fallback: 0,
            failed: 0,
          };
          return (
            <div key={ch.id} className="rounded-xl bg-[#FAF9F5] px-2.5 py-2 text-[11px]">
              <div className="font-bold text-[#1C1F26]">{ch.label}</div>
              <div className="mt-0.5 flex flex-wrap gap-x-1.5">
                <span className="font-semibold text-[#0D7A5F]" title="Gửi thành công">
                  {formatCount(stats.sent)}
                </span>
                <span className="text-[#A1A1AA]">·</span>
                <span className="font-semibold text-[#A46700]" title="Gửi kèm fallback">
                  {formatCount(stats.fallback)}
                </span>
                <span className="text-[#A1A1AA]">·</span>
                <span
                  className={`font-semibold ${stats.failed > 0 ? 'text-[#D9381E]' : 'text-[#71717A]'}`}
                  title="Lỗi gửi"
                >
                  {formatCount(stats.failed)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {props.run.days.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {props.run.days.map((day, idx) => (
            <React.Fragment key={day.date}>
              {idx > 0 && <span className="text-[10px] text-[#A1A1AA]">→</span>}
              <div
                className={`rounded-lg border px-2 py-1 text-center text-[10px] leading-tight ${getDayChipClass(day)}`}
                title={formatFullDate(day.date)}
              >
                <div className="font-bold">{formatDayLabel(day.daysBefore)}</div>
                <div>
                  {formatShortDate(day.date)} · {formatCount(day.reachedUsers)}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}

      {props.run.giftIdeas && (
        <p className="text-[11px] text-[#52786B]">🎁 Gợi ý quà: {props.run.giftIdeas}</p>
      )}

      {props.run.customScheduleUsers > 0 && (
        <p className="text-[11px] text-[#8B6B23]">
          ⓘ {formatCount(props.run.customScheduleUsers)} người dùng đổi giờ riêng
        </p>
      )}

      <div className="mt-auto flex items-center justify-end gap-2 border-t border-[#F0ECE1] pt-3">
        <ConfirmDeleteButton
          isDeleting={props.isDeleting}
          confirmText="Xóa nhật ký cả đợt? Không gửi lại thông báo."
          ariaLabel="Xóa nhật ký của đợt gửi này"
          onConfirm={props.onDelete}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F8D0C8] text-[#D9381E] transition-colors hover:bg-[#FDEEEB]"
        >
          <TrashIcon size={14} />
        </ConfirmDeleteButton>
        <button
          type="button"
          onClick={props.onViewRecipients}
          className="rounded-full bg-[#0D7A5F] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0b654e]"
        >
          Xem người nhận
        </button>
      </div>
    </div>
  );
};

type RecipientChannelCellProps = {
  cell: BroadcastRecipientChannelCell | undefined;
  isResending: boolean;
  onResend: (logId: number) => void;
};

const RecipientChannelCell: React.FC<RecipientChannelCellProps> = (props) => {
  if (!props.cell) {
    return <span className="text-[#A1A1AA]">—</span>;
  }
  const { cell } = props;
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${CELL_STATUS_CLASS[cell.status]}`}
        title={cell.lastError ?? formatDateTime(cell.sentAt)}
      >
        {CELL_STATUS_LABEL[cell.status]}
      </span>
      {cell.status === 'FAILED' && (
        <button
          type="button"
          onClick={() => {
            props.onResend(cell.logId);
          }}
          disabled={props.isResending}
          className="text-[10px] font-semibold text-[#0D7A5F] hover:underline disabled:opacity-50"
        >
          {props.isResending ? 'Đang gửi...' : 'Gửi lại'}
        </button>
      )}
    </div>
  );
};

type RecipientsTableProps = {
  run: BroadcastRunItem;
  items: BroadcastRecipientItem[];
  resendingLogId: number | null;
  onResend: (item: BroadcastRecipientItem, logId: number) => void;
};

const RecipientsTable: React.FC<RecipientsTableProps> = (props) => (
  <div className="overflow-x-auto rounded-xl border border-[#E8E4DC]">
    <table className="w-full text-left text-[11px]">
      <thead className="bg-[#FAF9F5] text-[10px] font-bold tracking-wider text-[#71717A] uppercase">
        <tr>
          <th className="px-3 py-2">Người dùng</th>
          <th className="px-3 py-2">Mốc</th>
          {DELIVERY_CHANNELS.map((ch) => (
            <th key={ch.id} className="px-3 py-2">
              {ch.label}
            </th>
          ))}
          <th className="px-3 py-2">Thời gian gửi</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-[#F3EFE6] bg-white">
        {props.items.map((item) => (
          <tr key={item.key} className="hover:bg-[#FAF9F5]">
            <td className="px-3 py-2 whitespace-nowrap">
              <div className="font-medium text-[#1C1F26]">{item.targetEmail ?? '—'}</div>
              <div className="text-[10px] text-[#71717A]">#{item.userId}</div>
            </td>
            <td className="px-3 py-2 whitespace-nowrap text-[#374151]">
              {props.run.campaign === 'DAILY_CHECKIN'
                ? formatFullDate(props.run.occurrenceDate)
                : formatDayLabel(item.daysBefore)}
            </td>
            {DELIVERY_CHANNELS.map((ch) => {
              const cell = item.channels[ch.id];
              return (
                <td key={ch.id} className="px-3 py-2 whitespace-nowrap">
                  <RecipientChannelCell
                    cell={cell}
                    isResending={cell !== undefined && props.resendingLogId === cell.logId}
                    onResend={(logId) => {
                      props.onResend(item, logId);
                    }}
                  />
                </td>
              );
            })}
            <td className="px-3 py-2 whitespace-nowrap text-[#374151]">
              {formatDateTime(item.sentAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

type RecipientsModalProps = {
  run: BroadcastRunItem;
  onClose: () => void;
  onFeedback: FeedbackHandler;
};

const RecipientsModal: React.FC<RecipientsModalProps> = (props) => {
  const [page, setPage] = useState<number>(1);
  const [status, setStatus] = useState<BroadcastRecipientStatusFilter>('ALL');
  const [channel, setChannel] = useState<'ALL' | BroadcastDeliveryChannel>('ALL');
  const [daysBefore, setDaysBefore] = useState<number | null>(null);
  const [searchDraft, setSearchDraft] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [items, setItems] = useState<BroadcastRecipientItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [resendingLogId, setResendingLogId] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const { onClose } = props;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const runId = props.run.id;
  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const res = await fetchBroadcastRecipients(runId, {
          page,
          limit: RECIPIENTS_PAGE_SIZE,
          status,
          channel,
          search,
          daysBefore,
        });
        if (active) {
          setItems(res.items);
          setTotal(res.total);
        }
      } catch (error: unknown) {
        if (active) {
          setItems([]);
          setLoadError(error instanceof Error ? error.message : 'Không thể tải người nhận');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [runId, page, status, channel, search, daysBefore, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / RECIPIENTS_PAGE_SIZE));

  const handleResend = async (item: BroadcastRecipientItem, logId: number) => {
    try {
      setResendingLogId(logId);
      const result = await resendNotification(logId, item.targetEmail ?? undefined);
      props.onFeedback({
        type: 'success',
        message: result.message ?? `Đã gửi lại thông báo #${logId}`,
      });
      setReloadKey((prev) => prev + 1);
    } catch (error: unknown) {
      props.onFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Lỗi khi gửi lại thông báo',
      });
    } finally {
      setResendingLogId(null);
    }
  };

  const selectClass =
    'h-8 rounded-full border border-[#DCD7CD] bg-white px-3 text-[11px] text-[#1C1F26] focus:border-[#0D7A5F] focus:outline-hidden';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Đóng danh sách người nhận"
        onClick={props.onClose}
        className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-xs"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-[#E8E4DC] bg-white p-6 text-[#1C1F26] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F0ECE1] pb-3">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#0D7A5F] uppercase">
              Người nhận · {formatCount(props.run.reachedUsers)}/
              {formatCount(props.run.targetUsers)} người
            </span>
            <h3 className="text-base font-bold text-[#1C1F26]">{props.run.title}</h3>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#71717A] hover:bg-[#F9F8F5] hover:text-[#1C1F26]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <form
            className="relative w-full sm:w-64"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setSearch(searchDraft);
            }}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#9CA3AF]">
              <SearchIcon size={13} />
            </div>
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => {
                setSearchDraft(e.target.value);
              }}
              placeholder="Tìm email hoặc userId (Enter)"
              className="h-8 w-full rounded-full border border-[#DCD7CD] bg-white pr-3 pl-8 text-[11px] text-[#1C1F26] placeholder-[#9CA3AF] focus:border-[#0D7A5F] focus:outline-hidden"
            />
          </form>

          <select
            aria-label="Lọc trạng thái"
            value={status}
            onChange={(e) => {
              const next = e.target.value;
              if (
                next === 'ALL' ||
                next === 'SENT' ||
                next === 'SENT_WITH_FALLBACK' ||
                next === 'FAILED'
              ) {
                setPage(1);
                setStatus(next);
              }
            }}
            className={selectClass}
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="SENT">SENT</option>
            <option value="SENT_WITH_FALLBACK">SENT_WITH_FALLBACK</option>
            <option value="FAILED">FAILED</option>
          </select>

          <select
            aria-label="Lọc kênh"
            value={channel}
            onChange={(e) => {
              const next = DELIVERY_CHANNELS.find((ch) => ch.id === e.target.value);
              setPage(1);
              setChannel(next ? next.id : 'ALL');
            }}
            className={selectClass}
          >
            <option value="ALL">Mọi kênh</option>
            {DELIVERY_CHANNELS.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.label}
              </option>
            ))}
          </select>

          {props.run.days.length > 0 && (
            <select
              aria-label="Lọc mốc nhắc"
              value={daysBefore === null ? 'ALL' : String(daysBefore)}
              onChange={(e) => {
                setPage(1);
                setDaysBefore(e.target.value === 'ALL' ? null : Number(e.target.value));
              }}
              className={selectClass}
            >
              <option value="ALL">Mọi mốc</option>
              {props.run.days.map((day) => (
                <option key={day.date} value={day.daysBefore}>
                  {formatDayLabel(day.daysBefore)} ({formatShortDate(day.date)})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setPage(1);
              setStatus(status === 'FAILED' ? 'ALL' : 'FAILED');
            }}
            className={`rounded-full px-3.5 py-1.5 text-[11px] transition-colors ${
              status === 'FAILED'
                ? 'border border-[#F8D0C8] bg-[#FDEEEB] font-bold text-[#D9381E]'
                : 'border border-[#E5E0D8] bg-white font-medium text-[#4B5563] hover:bg-[#F9F8F5]'
            }`}
          >
            Chỉ lỗi
          </button>
        </div>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          {isLoading && (
            <div className="p-10 text-center text-xs text-[#71717A]">Đang tải người nhận...</div>
          )}
          {!isLoading && loadError && (
            <div className="p-8 text-center text-xs text-rose-500">{loadError}</div>
          )}
          {!isLoading && !loadError && items.length === 0 && (
            <div className="p-10 text-center text-xs text-[#71717A]">
              Chưa có người nhận nào phù hợp với bộ lọc.
            </div>
          )}
          {!isLoading && !loadError && items.length > 0 && (
            <RecipientsTable
              run={props.run}
              items={items}
              resendingLogId={resendingLogId}
              onResend={(item, logId) => {
                void handleResend(item, logId);
              }}
            />
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#F0ECE1] pt-3 text-[11px] text-[#71717A]">
          <span>
            {formatCount(total)} dòng · trang {page}/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => {
                setPage(page - 1);
              }}
              className="rounded-full border border-[#D5D0C5] bg-white px-3 py-1 font-semibold text-[#4B5563] hover:bg-[#F9F8F5] disabled:opacity-40"
            >
              ‹ Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                setPage(page + 1);
              }}
              className="rounded-full border border-[#D5D0C5] bg-white px-3 py-1 font-semibold text-[#4B5563] hover:bg-[#F9F8F5] disabled:opacity-40"
            >
              Sau ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

type CampaignFilter = 'ALL' | BroadcastCampaign;
type StatusFilter = 'ALL' | BroadcastRunStatus;

const CAMPAIGN_FILTERS: { id: CampaignFilter; label: string }[] = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'DAILY_CHECKIN', label: 'Điểm danh' },
  { id: 'NATIONAL_HOLIDAY', label: 'Ngày lễ' },
];

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'Mọi trạng thái' },
  { id: 'IN_PROGRESS', label: 'Đang chạy' },
  { id: 'UPCOMING', label: 'Sắp tới' },
  { id: 'COMPLETED', label: 'Đã xong' },
];

type AdminBroadcastRunsPanelProps = {
  refreshTrigger: number;
  onFeedback: FeedbackHandler;
};

export const AdminBroadcastRunsPanel: React.FC<AdminBroadcastRunsPanelProps> = (props) => {
  const [data, setData] = useState<BroadcastRunsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [campaign, setCampaign] = useState<CampaignFilter>('ALL');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [deletingRunId, setDeletingRunId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  // Tải tổng quan các đợt gửi và tự làm mới mỗi 10s (và khi quay lại tab)
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetchBroadcastRuns();
        if (active) {
          setData(res);
          setLoadError(null);
        }
      } catch (error: unknown) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Không thể tải dữ liệu');
        }
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void load();
      }
    };
    void load();
    const intervalId = setInterval(() => {
      void load();
    }, 10_000);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [props.refreshTrigger, reloadKey]);

  const handleDeleteRun = async (run: BroadcastRunItem) => {
    try {
      setDeletingRunId(run.id);
      const res = await deleteBroadcastRun(run.id);
      props.onFeedback({
        type: 'success',
        message: `Đã xóa ${formatCount(res.deletedCount ?? 0)} nhật ký của đợt "${run.title}".`,
      });
      setReloadKey((prev) => prev + 1);
    } catch (error: unknown) {
      props.onFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Lỗi khi xóa đợt gửi',
      });
    } finally {
      setDeletingRunId(null);
    }
  };

  const runs = (data?.items ?? []).filter(
    (run) =>
      (campaign === 'ALL' || run.campaign === campaign) &&
      (status === 'ALL' || run.status === status),
  );
  const selectedRun = data?.items.find((run) => run.id === selectedRunId) ?? null;

  return (
    <div className="space-y-5">
      {data && <BroadcastSummaryStrip summary={data.summary} />}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {CAMPAIGN_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setCampaign(f.id);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                campaign === f.id
                  ? 'border border-[#A2D8C9] bg-[#D5EDE6] font-bold text-[#0D7A5F] shadow-xs'
                  : 'border border-[#E5E0D8] bg-white font-medium text-[#4B5563] hover:bg-[#F9F8F5]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setStatus(f.id);
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                status === f.id
                  ? 'bg-[#1C1F26] font-bold text-white'
                  : 'bg-[#EAE6DD] text-[#71717A] hover:bg-[#DDD8CD]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!data && !loadError && (
        <div className="rounded-2xl border border-[#E8E4DC] bg-white p-12 text-center text-xs text-[#71717A]">
          Đang tải các đợt gửi hàng loạt...
        </div>
      )}
      {loadError && (
        <div className="rounded-2xl border border-[#F8D0C8] bg-[#FDEEEB] p-6 text-center text-xs text-[#D9381E]">
          {loadError}
        </div>
      )}
      {data && runs.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E8E4DC] bg-white p-12 text-center text-xs text-[#71717A]">
          Không có đợt gửi nào phù hợp với bộ lọc hiện tại.
        </div>
      )}
      {runs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {runs.map((run) => (
            <BroadcastRunCard
              key={run.id}
              run={run}
              isDeleting={deletingRunId === run.id}
              onViewRecipients={() => {
                setSelectedRunId(run.id);
              }}
              onDelete={() => {
                void handleDeleteRun(run);
              }}
            />
          ))}
        </div>
      )}

      {selectedRun && (
        <RecipientsModal
          run={selectedRun}
          onClose={() => {
            setSelectedRunId(null);
          }}
          onFeedback={props.onFeedback}
        />
      )}
    </div>
  );
};
