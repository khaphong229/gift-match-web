'use client';

import React, { useEffect, useState } from 'react';
import { CloseIcon, SearchIcon } from '@/components/icons';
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
  BroadcastReminderState,
  BroadcastRunItem,
  BroadcastRunStatus,
  BroadcastRunsResponse,
  BroadcastSummary,
} from '../types/notificationLog';

type FeedbackHandler = (feedback: { type: 'success' | 'error'; message: string }) => void;

const DELIVERY_CHANNELS: { id: BroadcastDeliveryChannel; label: string }[] = [
  { id: 'IN_APP', label: 'In-App' },
  { id: 'EMAIL', label: 'Email' },
  { id: 'WEB_PUSH', label: 'Web Push' },
];

const RUN_STATUS_BADGE: Record<BroadcastRunStatus, { label: string; className: string }> = {
  IN_PROGRESS: { label: 'Đang chạy', className: 'bg-[#ECFDF5] text-[#15803D]' },
  UPCOMING: { label: 'Sắp tới', className: 'bg-[#F3EFE6] text-[#4B5058]' },
  COMPLETED: { label: 'Đã xong', className: 'bg-[#F3EFE6] text-[#23272D]' },
};

const CELL_STATUS_CLASS: Record<BroadcastRecipientChannelCell['status'], string> = {
  SENT: 'bg-[#ECFDF5] text-[#15803D]',
  SENT_WITH_FALLBACK: 'bg-[#ECFDF5] text-[#15803D]',
  FAILED: 'bg-[#FEF2F2] text-[#C83E3B]',
  PENDING: 'bg-[#F3EFE6] text-[#4B5058]',
  NOT_SENT: 'bg-[#FEF2F2] text-[#C83E3B]',
  DISABLED: 'bg-[#F3EFE6] text-[#7D828A]',
};

const CELL_STATUS_LABEL: Record<BroadcastRecipientChannelCell['status'], string> = {
  SENT: 'Đã gửi',
  SENT_WITH_FALLBACK: 'Đã gửi',
  FAILED: 'Thất bại',
  PENDING: 'Đang chờ',
  NOT_SENT: 'Chưa gửi',
  DISABLED: 'Đã tắt',
};

const REMINDER_STATE_BADGE: Record<BroadcastReminderState, { label: string; className: string }> = {
  REMINDED: { label: 'Đã nhắc', className: 'bg-[#ECFDF5] text-[#15803D]' },
  PENDING: { label: 'Đang chờ', className: 'bg-[#FDF3D8] text-[#7A5300]' },
  NOT_SENT: { label: 'Chưa nhắc', className: 'bg-[#F3EFE6] text-[#4B5058]' },
  FAILED: { label: 'Lỗi', className: 'bg-[#FEF2F2] text-[#C83E3B]' },
  SKIPPED_CHECKED_IN: {
    label: 'Đã điểm danh',
    className: 'bg-[#EEF2FF] text-[#4338CA]',
  },
  DISABLED: { label: 'Đã tắt', className: 'bg-[#F3EFE6] text-[#7D828A]' },
};

const RECIPIENTS_PAGE_SIZE = 20;

/**
 * Returns today's date in Vietnam time.
 * @returns Date string in YYYY-MM-DD format.
 */
const getVnToday = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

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

const getCampaignLabel = (campaign: BroadcastCampaign): string => {
  if (campaign === 'DAILY_CHECKIN') {
    return 'Nhắc điểm danh';
  }
  if (campaign === 'NATIONAL_HOLIDAY') {
    return 'Ngày lễ';
  }
  return 'Thông báo Admin';
};

const getRecipientMilestone = (
  campaign: BroadcastCampaign,
  occurrenceDate: string,
  daysBefore: number,
): string => {
  if (campaign === 'DAILY_CHECKIN') {
    return formatFullDate(occurrenceDate);
  }
  if (campaign === 'NATIONAL_HOLIDAY') {
    return formatDayLabel(daysBefore);
  }
  return '—';
};

const formatDateTime = (iso: string | null): string => {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
};

const getDayChipClass = (day: BroadcastRunItem['days'][number]): string => {
  if (day.isToday) {
    return 'border-[#EF6B5B] bg-[#EF6B5B] text-white';
  }
  if (day.isPast) {
    return 'border-[#ECE6DA] bg-[#FDE8E1] text-[#EF6B5B]';
  }
  return 'border-dashed border-[#ECE6DA] bg-white text-[#7D828A]';
};

const BroadcastSummaryStrip: React.FC<{ summary: BroadcastSummary }> = (props) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#7D828A]">Tổng người dùng</div>
      <div className="mt-1 text-3xl font-extrabold text-[#23272D]">
        {formatCount(props.summary.totalUsers)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FDE8E1] p-5">
      <div className="text-xs font-medium text-[#7D828A]">Bật nhắc điểm danh</div>
      <div className="mt-1 text-3xl font-extrabold text-[#EF6B5B]">
        {formatCount(props.summary.checkinEnabledUsers)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FDF3D8] p-5">
      <div className="text-xs font-medium text-[#7A5300]">Bật nhắc ngày lễ</div>
      <div className="mt-1 text-3xl font-extrabold text-[#7A5300]">
        {formatCount(props.summary.holidayEnabledUsers)}
      </div>
    </div>
    <div className="rounded-2xl border border-[#ECE6DA] bg-[#F3EFE6] p-5">
      <div className="text-xs font-medium text-[#7D828A]">Đợt đang chạy / sắp tới</div>
      <div className="mt-1 text-3xl font-extrabold text-[#4B5058]">
        {props.summary.inProgressRuns} / {props.summary.upcomingRuns}
      </div>
    </div>
  </div>
);

type DayNavigation = {
  handlePrev: (() => void) | null;
  handleNext: (() => void) | null;
};

/**
 * Điều hướng ngày trước/sau giữa các đợt nhắc điểm danh.
 *
 * @param options - Danh sách đợt gửi, ngày đang xem và hàm đổi ngày.
 * @returns Hàm chuyển ngày trước/sau, hoặc null nếu không còn ngày.
 */
const getCheckinNavigation = (options: {
  runs: BroadcastRunItem[];
  currentDate: string;
  onChange: (date: string) => void;
}): DayNavigation => {
  const dates = options.runs
    .filter((run) => run.campaign === 'DAILY_CHECKIN')
    .map((run) => run.occurrenceDate)
    .toSorted();
  const index = dates.indexOf(options.currentDate);
  const prevDate = index > 0 ? dates[index - 1] : undefined;
  const nextDate = index === -1 ? undefined : dates[index + 1];
  return {
    handlePrev: prevDate
      ? () => {
          options.onChange(prevDate);
        }
      : null,
    handleNext: nextDate
      ? () => {
          options.onChange(nextDate);
        }
      : null,
  };
};

type BroadcastRunCardProps = {
  run: BroadcastRunItem;
  dayNavigation?: DayNavigation;
  onViewRecipients: () => void;
  onDelete: () => void;
};

const DayNavButton: React.FC<{ label: string; onClick: (() => void) | null }> = (props) => (
  <button
    type="button"
    disabled={props.onClick === null}
    onClick={() => {
      props.onClick?.();
    }}
    className="rounded-full border border-[#ECE6DA] bg-white px-3 py-1 text-[11px] font-semibold text-[#4B5058] hover:bg-[#FCF9F2] disabled:opacity-40"
  >
    {props.label}
  </button>
);

const BroadcastRunCard: React.FC<BroadcastRunCardProps> = (props) => {
  const badge = RUN_STATUS_BADGE[props.run.status];
  const percent =
    props.run.targetUsers > 0
      ? Math.min(100, Math.round((props.run.reachedUsers / props.run.targetUsers) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold tracking-wider text-[#EF6B5B] uppercase">
            {getCampaignLabel(props.run.campaign)}
          </div>
          <h3 className="text-sm font-bold text-[#23272D]">{props.run.title}</h3>
          <p className="mt-0.5 text-[11px] text-[#7D828A]">{props.run.scheduleText}</p>
        </div>
        <span
          className={`shrink-0 rounded-md px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
        >
          {badge.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <span className="text-[#7D828A]">Lần gửi tiếp theo: </span>
          <span className="font-semibold text-[#D95D4C]">{props.run.nextSendAtText ?? '—'}</span>
        </div>
        <div>
          <span className="text-[#7D828A]">Lần gửi gần nhất: </span>
          <span className="font-semibold text-[#23272D]">
            {props.run.lastSentAt ? formatDateTime(props.run.lastSentAt) : 'Chưa gửi'}
          </span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#23272D]">
            Đã nhận: {formatCount(props.run.reachedUsers)} / {formatCount(props.run.targetUsers)}{' '}
            người ({percent}%)
          </span>
          <span
            className={
              props.run.failedUsers > 0 ? 'font-bold text-[#C83E3B]' : 'font-medium text-[#7D828A]'
            }
          >
            {formatCount(props.run.failedUsers)} người lỗi
          </span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#ECE6DA]">
          <div className="h-full rounded-full bg-[#EF6B5B]" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-1 text-[10px] text-[#7D828A]">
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
            <div key={ch.id} className="rounded-xl bg-[#FCF9F2] px-2.5 py-2 text-[11px]">
              <div className="font-bold text-[#23272D]">{ch.label}</div>
              <div className="mt-0.5 flex flex-wrap gap-x-1.5">
                <span className="font-semibold text-[#15803D]" title="Gửi thành công">
                  {formatCount(stats.sent + stats.fallback)} đã gửi
                </span>
                <span className="text-[#7D828A]">·</span>
                <span
                  className={`font-semibold ${stats.failed > 0 ? 'text-[#C83E3B]' : 'text-[#7D828A]'}`}
                  title="Lỗi gửi"
                >
                  {formatCount(stats.failed)} lỗi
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
              {idx > 0 && <span className="text-[10px] text-[#7D828A]">→</span>}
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
        <p className="text-[11px] text-[#7D828A]">Gợi ý quà: {props.run.giftIdeas}</p>
      )}

      {props.run.customScheduleUsers > 0 && (
        <p className="text-[11px] text-[#7A5300]">
          ⓘ {formatCount(props.run.customScheduleUsers)} người dùng đổi giờ riêng
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#ECE6DA] pt-3">
        {props.dayNavigation ? (
          <div className="flex items-center gap-1.5">
            <DayNavButton label="‹ Ngày hôm trước" onClick={props.dayNavigation.handlePrev} />
            <DayNavButton label="Ngày hôm sau ›" onClick={props.dayNavigation.handleNext} />
          </div>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={props.onDelete}
            className="rounded-full border border-[#C83E3B]/30 px-3 py-1.5 text-xs font-semibold text-[#C83E3B] transition-colors hover:bg-[#FEF2F2]"
          >
            Xóa
          </button>
          <button
            type="button"
            onClick={props.onViewRecipients}
            className="rounded-full bg-[#EF6B5B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
          >
            Xem người nhận
          </button>
        </div>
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
    return <span className="text-[#7D828A]">—</span>;
  }
  const { cell } = props;
  const { logId } = cell;
  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${CELL_STATUS_CLASS[cell.status]}`}
        title={cell.lastError ?? formatDateTime(cell.sentAt)}
      >
        {CELL_STATUS_LABEL[cell.status]}
      </span>
      {cell.status === 'FAILED' && logId !== null && (
        <button
          type="button"
          onClick={() => {
            props.onResend(logId);
          }}
          disabled={props.isResending}
          className="text-[10px] font-semibold text-[#EF6B5B] hover:underline disabled:opacity-50"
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
  <div className="overflow-x-auto rounded-xl border border-[#ECE6DA]">
    <table className="w-full text-left text-[11px]">
      <thead className="bg-[#FCF9F2] text-[10px] font-bold tracking-wider text-[#7D828A] uppercase">
        <tr>
          <th className="px-3 py-2">Người dùng</th>
          <th className="px-3 py-2">Trạng thái</th>
          <th className="px-3 py-2">Giờ cấu hình</th>
          <th className="px-3 py-2">Mốc</th>
          {DELIVERY_CHANNELS.map((ch) => (
            <th key={ch.id} className="px-3 py-2">
              {ch.label}
            </th>
          ))}
          <th className="px-3 py-2">Thời điểm nhắc</th>
          <th className="px-3 py-2">Lần gửi gần nhất</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-[#F3EFE6] bg-white">
        {props.items.map((item) => (
          <tr key={item.key} className="hover:bg-[#FCF9F2]">
            <td className="px-3 py-2 whitespace-nowrap">
              <div className="font-medium text-[#23272D]">{item.targetEmail ?? '—'}</div>
              <div className="text-[10px] text-[#7D828A]">#{item.userId}</div>
            </td>
            <td className="px-3 py-2 whitespace-nowrap">
              {item.reminderState ? (
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${REMINDER_STATE_BADGE[item.reminderState].className}`}
                >
                  {REMINDER_STATE_BADGE[item.reminderState].label}
                </span>
              ) : (
                <span className="text-[#7D828A]">—</span>
              )}
            </td>
            <td className="px-3 py-2 font-semibold whitespace-nowrap text-[#23272D]">
              {item.remindTime ?? '—'}
            </td>
            <td className="px-3 py-2 whitespace-nowrap text-[#4B5058]">
              {getRecipientMilestone(props.run.campaign, props.run.occurrenceDate, item.daysBefore)}
            </td>
            {DELIVERY_CHANNELS.map((ch) => {
              const cell = item.channels[ch.id];
              return (
                <td key={ch.id} className="px-3 py-2 whitespace-nowrap">
                  <RecipientChannelCell
                    cell={cell}
                    isResending={
                      cell !== undefined &&
                      cell.logId !== null &&
                      props.resendingLogId === cell.logId
                    }
                    onResend={(logId) => {
                      props.onResend(item, logId);
                    }}
                  />
                </td>
              );
            })}
            <td className="px-3 py-2 whitespace-nowrap text-[#4B5058]">
              {formatDateTime(item.scheduledAt)}
            </td>
            <td className="px-3 py-2 whitespace-nowrap text-[#4B5058]">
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
    'h-8 rounded-full border border-[#ECE6DA] bg-white px-3 text-[11px] text-[#23272D] focus:border-[#EF6B5B] focus:outline-hidden';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Đóng danh sách người nhận"
        onClick={props.onClose}
        className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-xs"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-3">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#EF6B5B] uppercase">
              Người nhận · {formatCount(props.run.reachedUsers)}/
              {formatCount(props.run.targetUsers)} người
            </span>
            <h3 className="text-base font-bold text-[#23272D]">{props.run.title}</h3>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#7D828A] hover:bg-[#FCF9F2] hover:text-[#23272D]"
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
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#7D828A]">
              <SearchIcon size={13} />
            </div>
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => {
                setSearchDraft(e.target.value);
              }}
              placeholder="Tìm email hoặc userId (Enter)"
              className="h-8 w-full rounded-full border border-[#ECE6DA] bg-white pr-3 pl-8 text-[11px] text-[#23272D] placeholder-[#7D828A] focus:border-[#EF6B5B] focus:outline-hidden"
            />
          </form>

          <select
            aria-label="Lọc trạng thái"
            value={status}
            onChange={(e) => {
              const next = e.target.value;
              if (next === 'ALL' || next === 'SENT' || next === 'FAILED' || next === 'NOT_SENT') {
                setPage(1);
                setStatus(next);
              }
            }}
            className={selectClass}
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="SENT">Đã nhắc</option>
            <option value="NOT_SENT">Chưa nhắc / đang chờ</option>
            <option value="FAILED">Lỗi</option>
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
        </div>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          {isLoading && (
            <div className="p-10 text-center text-xs text-[#7D828A]">Đang tải người nhận...</div>
          )}
          {!isLoading && loadError && (
            <div className="p-8 text-center text-xs text-[#C83E3B]">{loadError}</div>
          )}
          {!isLoading && !loadError && items.length === 0 && (
            <div className="p-10 text-center text-xs text-[#7D828A]">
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

        <div className="mt-3 flex items-center justify-between border-t border-[#ECE6DA] pt-3 text-[11px] text-[#7D828A]">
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
              className="rounded-full border border-[#ECE6DA] bg-white px-3 py-1 font-semibold text-[#4B5058] hover:bg-[#FCF9F2] disabled:opacity-40"
            >
              ‹ Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                setPage(page + 1);
              }}
              className="rounded-full border border-[#ECE6DA] bg-white px-3 py-1 font-semibold text-[#4B5058] hover:bg-[#FCF9F2] disabled:opacity-40"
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
  { id: 'ADMIN_CUSTOM', label: 'Thông báo Admin' },
];

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'Mọi trạng thái' },
  { id: 'IN_PROGRESS', label: 'Đang chạy' },
  { id: 'UPCOMING', label: 'Sắp tới' },
  { id: 'COMPLETED', label: 'Đã xong' },
];

/**
 * Hộp thoại xác nhận xóa một đợt gửi hàng loạt.
 *
 * @param props - Tiêu đề đợt gửi, trạng thái đang xóa và các hàm hủy/xác nhận.
 * @returns Hộp thoại xác nhận xóa.
 */
const DeleteBroadcastDialog: React.FC<{
  title: string;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = (props) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#23272D]/45 p-4">
    <dialog
      open
      aria-modal="true"
      aria-labelledby="delete-broadcast-title"
      className="relative m-0 w-full max-w-md rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-gm-modal"
    >
      <h2 id="delete-broadcast-title" className="text-lg font-bold text-[#23272D]">
        Xóa đợt gửi hàng loạt?
      </h2>
      <p className="mt-2 text-sm text-[#7D828A]">
        “{props.title}” sẽ bị xóa cùng toàn bộ nhật ký của đợt này. Các lịch chưa gửi sẽ không còn
        gửi cho người dùng nữa.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          disabled={props.isDeleting}
          onClick={props.onCancel}
          className="rounded-full border border-[#ECE6DA] px-4 py-2 text-xs font-semibold text-[#4B5058]"
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={props.isDeleting}
          onClick={props.onConfirm}
          className="rounded-full bg-[#C83E3B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {props.isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
        </button>
      </div>
    </dialog>
  </div>
);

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
  const [deleteRunId, setDeleteRunId] = useState<string | null>(null);
  const [isDeletingRun, setIsDeletingRun] = useState(false);
  const [checkinDate, setCheckinDate] = useState<string>(getVnToday);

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
  }, [props.refreshTrigger]);

  const checkinNavigation = getCheckinNavigation({
    runs: data?.items ?? [],
    currentDate: checkinDate,
    onChange: setCheckinDate,
  });

  // Nhắc điểm danh chỉ hiện 1 thẻ cho ngày đang xem; thứ tự giữ theo backend (chờ gửi gần nhất trước)
  const runs = (data?.items ?? []).filter(
    (run) =>
      (run.campaign !== 'DAILY_CHECKIN' || run.occurrenceDate === checkinDate) &&
      (campaign === 'ALL' || run.campaign === campaign) &&
      (status === 'ALL' || run.status === status),
  );
  const selectedRun = data?.items.find((run) => run.id === selectedRunId) ?? null;
  const deleteRun = data?.items.find((run) => run.id === deleteRunId) ?? null;

  const handleConfirmDelete = async () => {
    if (!deleteRunId) {
      return;
    }
    try {
      setIsDeletingRun(true);
      await deleteBroadcastRun(deleteRunId);
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.filter((run) => run.id !== deleteRunId),
            }
          : current,
      );
      setDeleteRunId(null);
      props.onFeedback({
        type: 'success',
        message: 'Đã xóa đợt gửi và hủy các lịch nhắc chưa gửi.',
      });
    } catch (error: unknown) {
      props.onFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể xóa đợt gửi',
      });
    } finally {
      setIsDeletingRun(false);
    }
  };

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
                  ? 'border border-[#EF6B5B] bg-[#FDE8E1] font-bold text-[#EF6B5B] shadow-xs'
                  : 'border border-[#ECE6DA] bg-white font-medium text-[#4B5058] hover:bg-[#FCF9F2]'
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
                  ? 'bg-[#23272D] font-bold text-white'
                  : 'bg-[#F3EFE6] text-[#7D828A] hover:bg-[#ECE6DA]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!data && !loadError && (
        <div className="rounded-2xl border border-[#ECE6DA] bg-white p-12 text-center text-xs text-[#7D828A]">
          Đang tải các đợt gửi hàng loạt...
        </div>
      )}
      {loadError && (
        <div className="rounded-2xl border border-[#C83E3B] bg-[#FEF2F2] p-6 text-center text-xs text-[#C83E3B]">
          {loadError}
        </div>
      )}
      {data && runs.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#ECE6DA] bg-white p-12 text-center text-xs text-[#7D828A]">
          Không có đợt gửi nào phù hợp với bộ lọc hiện tại.
        </div>
      )}
      {runs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {runs.map((run) => (
            <BroadcastRunCard
              key={run.id}
              run={run}
              dayNavigation={run.campaign === 'DAILY_CHECKIN' ? checkinNavigation : undefined}
              onViewRecipients={() => {
                setSelectedRunId(run.id);
              }}
              onDelete={() => {
                setDeleteRunId(run.id);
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

      {deleteRun && (
        <DeleteBroadcastDialog
          title={deleteRun.title}
          isDeleting={isDeletingRun}
          onCancel={() => {
            setDeleteRunId(null);
          }}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      )}
    </div>
  );
};
