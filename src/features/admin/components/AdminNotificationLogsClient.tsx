'use client';

import React, { useEffect, useState } from 'react';
import { CloseIcon, RefreshIcon, SearchIcon } from '@/components/icons';
import { Select } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { subscribeToPushNotifications } from '@/features/notification/services/pushNotification';
import {
  fetchAdminNotificationLogs,
  fetchEventSendHistory,
  createAdminBroadcast,
  resendNotification,
  testDispatchNotification,
  triggerCronScan,
  updateEventGiftStatus,
} from '../services/adminNotificationApi';
import type {
  AdminNotificationLogItem,
  CreateAdminBroadcastPayload,
  EventSendHistoryItem,
  NotificationChannel,
  NotificationSendStatus,
} from '../types/notificationLog';
import { AdminBroadcastRunsPanel } from './AdminBroadcastRunsPanel';

const resolvePushNotificationGranted = (): boolean => {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    return Notification.permission === 'granted';
  }
  return false;
};

const getSubscribeButtonLabel = (subscribing: boolean, subscribed: boolean): string => {
  if (subscribing) {
    return 'Đang kích hoạt...';
  }
  if (subscribed) {
    return 'Web Push: Đã bật';
  }
  return 'Bật Web Push trên máy này';
};

const formatEventTitle = (title?: string): string => {
  if (!title) {
    return '—';
  }
  const match = /^Còn\s+(\d+\s+ngày):\s*(.+)$/iu.exec(title);
  if (match) {
    const [, days, eventName] = match;
    if (days && eventName) {
      return `${eventName} · còn ${days.toLowerCase()}`;
    }
  }
  return title;
};

const formatDisplayEventDate = (dateStr?: string | null): string => {
  if (!dateStr) {
    return '—';
  }
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

const formatChannelLabel = (channel: string): string => {
  if (channel === 'WEB_PUSH') {
    return 'Web Push';
  }
  if (channel === 'EMAIL') {
    return 'Email';
  }
  if (channel === 'IN_APP') {
    return 'Trong ứng dụng';
  }
  return channel;
};

/**
 * Nhãn của nút đánh dấu quà cho một sự kiện.
 *
 * @param options - Trạng thái đang lưu và trạng thái đã chuẩn bị quà.
 * @returns Nhãn hiển thị trên nút.
 */
const getGiftToggleLabel = (options: { isUpdating: boolean; giftPrepared: boolean }) => {
  if (options.isUpdating) {
    return 'Đang lưu...';
  }
  return options.giftPrepared ? '×' : '0';
};

const resolveIssueType = (item: AdminNotificationLogItem): string => {
  if (item.sendStatus === 'MISSED') {
    return 'Nhắc trễ / quá hạn';
  }
  if (item.sendStatus === 'SENT_WITH_FALLBACK') {
    if (item.fallbackReason === 'NO_GIFT_AVAILABLE') {
      return 'Không có quà';
    }
    if (!item.suggestedProducts?.length) {
      return 'Không có gợi ý quà';
    }
    return 'Catalog/Dịch vụ phụ trợ lỗi';
  }
  if (item.sendStatus === 'FAILED') {
    const text = `${item.lastError ?? ''} ${item.fallbackReason ?? ''}`.toLowerCase();
    if (text.includes('email') || text.includes('smtp')) {
      return 'Lỗi Email';
    }
    if (text.includes('push') || text.includes('410') || text.includes('subscription')) {
      return 'Lỗi Web Push';
    }
    if (text.includes('catalog')) {
      return 'Không có quà/Catalog';
    }
    if (text.includes('recipient') || text.includes('người nhận')) {
      return 'Thiếu người nhận';
    }
    return 'Lỗi gửi thông báo';
  }
  if (item.sendStatus === 'PENDING') {
    return 'Đang chờ đến giờ';
  }
  return 'Không có sự cố';
};

const getChannelFilterLabel = (ch: NotificationChannel): string => {
  if (ch === 'ALL') {
    return 'Mọi kênh';
  }
  if (ch === 'EMAIL') {
    return 'Email';
  }
  if (ch === 'WEB_PUSH') {
    return 'Push';
  }
  return 'Trong ứng dụng';
};

/**
 * Extracts a readable message from an unknown thrown value.
 * @param error - Value caught in a catch block.
 * @param fallback - Message used when the value has no string `message`.
 * @returns The error message or the fallback.
 */
const getErrorMessage = (error: unknown, fallback: string): string =>
  typeof error === 'object' &&
  error !== null &&
  'message' in error &&
  typeof error.message === 'string'
    ? error.message
    : fallback;

const parseScheduledAtMs = (item: AdminNotificationLogItem): number | null => {
  if (!item.scheduledAt) {
    return null;
  }
  const t = new Date(item.scheduledAt).getTime();
  return Number.isNaN(t) ? null : t;
};

const parseNextReminderAtMs = (item: AdminNotificationLogItem): number | null => {
  if (!item.nextReminderAt || item.nextReminderAt === 'Đã hoàn thành') {
    return null;
  }
  const match = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/u.exec(item.nextReminderAt);
  if (!(match?.[1] && match[2] && match[3] && match[4] && match[5])) {
    return null;
  }
  const h = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const mon = Number(match[4]) - 1;
  const y = Number(match[5]);
  // Tạo Date theo giờ local (ICT +7) — đây là local time của thiết bị
  return new Date(y, mon, d, h, m, 0, 0).getTime();
};

const parseBodyTimeMs = (item: AdminNotificationLogItem): number | null => {
  if (!item.body) {
    return null;
  }
  const timeMatch = /lúc\s+(\d{1,2}:\d{2})/iu.exec(item.body);
  const dateMatch = /ngày\s+(\d{1,2}\/\d{1,2}\/\d{4})/iu.exec(item.body);
  if (!timeMatch?.[1]) {
    return null;
  }
  const [h, m] = timeMatch[1].split(':').map(Number);
  const target = new Date();
  if (dateMatch?.[1]) {
    const [d, mon, y] = dateMatch[1].split('/').map(Number);
    if (y !== undefined && d !== undefined) {
      target.setFullYear(y, (mon ?? 1) - 1, d);
    }
  }
  target.setHours(h ?? 8, m ?? 0, 0, 0);
  return target.getTime();
};

const PENDING_TARGET_PARSERS = [parseScheduledAtMs, parseNextReminderAtMs, parseBodyTimeMs];

/**
 * Resolves the target send time of a PENDING log from its fields, in priority order.
 * @param item - Notification log.
 * @returns The first truthy timestamp (ms), or null when none can be parsed.
 */
const resolvePendingTargetMs = (item: AdminNotificationLogItem): number | null => {
  // scheduledAt của bản PENDING luôn là thời điểm (ISO) của mốc nhắc tiếp theo
  for (const parse of PENDING_TARGET_PARSERS) {
    const t = parse(item);
    if (t) {
      return t;
    }
  }
  return null;
};

const formatRemainingTime = (diffMs: number): string => {
  const totalMins = Math.ceil(diffMs / 60_000);
  if (totalMins < 60) {
    return `Còn ~${totalMins} phút`;
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours < 24) {
    return `Còn ~${hours}h ${mins > 0 ? `${mins}p` : ''}`.trim();
  }
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  if (remainingHours > 0) {
    return `Còn ~${days} ngày ${remainingHours}h`;
  }
  return `Còn ~${days} ngày`;
};

const computePendingCountdown = (item: AdminNotificationLogItem): string => {
  if (item.sendStatus !== 'PENDING') {
    return '';
  }
  const targetTimeMs = resolvePendingTargetMs(item);
  if (!targetTimeMs) {
    return 'Đang chờ đến giờ gửi';
  }
  const diffMs = targetTimeMs - Date.now();
  if (diffMs <= 0) {
    return 'Đang quét gửi (sắp hoàn tất)';
  }
  return formatRemainingTime(diffMs);
};

/**
 * Thời điểm đại diện của log: PENDING dùng thời điểm dự kiến gửi, log đã gửi dùng thời điểm gửi.
 * @param item - Log thông báo
 * @returns Timestamp (ms), 0 nếu không hợp lệ
 */
const getLogReferenceTime = (item: AdminNotificationLogItem): number => {
  // Log đã gửi theo lịch: dùng giờ của mốc (đúng giờ người dùng cài), gửi thủ công: dùng sentAt
  const raw =
    item.sendStatus === 'PENDING'
      ? (item.scheduledAt ?? item.createdAt)
      : (item.scheduledAt ?? item.sentAt ?? item.createdAt);
  const time = new Date(raw).getTime();
  return Number.isNaN(time) ? 0 : time;
};

type MonthGroup = {
  year: number;
  month: number;
  label: string;
  items: AdminNotificationLogItem[];
};

const NOTIFICATION_PAGE_SIZE = 10;

const getPaginationItems = (page: number, pageCount: number): (number | 'ellipsis')[] => {
  if (pageCount <= 5) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  if (page <= 3) {
    return [1, 2, 3, 'ellipsis', pageCount];
  }
  if (page >= pageCount - 2) {
    return [1, 'ellipsis', pageCount - 2, pageCount - 1, pageCount];
  }
  return [1, 'ellipsis', page - 1, page, page + 1, 'ellipsis', pageCount];
};

/**
 * Tháng/năm của log: theo ngày sự kiện (cột "Ngày sự kiện"), nếu không có thì theo thời điểm gửi.
 * @param item - Log thông báo
 * @returns Năm và tháng (1-12)
 */
const getLogMonth = (item: AdminNotificationLogItem): { year: number; month: number } => {
  const match = /^(\d{4})-(\d{2})/u.exec(item.eventDate ?? item.occurrenceDate ?? '');
  if (match?.[1] && match[2]) {
    return { year: Number(match[1]), month: Number(match[2]) };
  }
  const d = new Date(getLogReferenceTime(item));
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
};

/**
 * Sắp xếp trong bảng: PENDING lên trước (mốc gần nhất trước), sau đó log đã gửi mới nhất trước.
 * @param a - Log thứ nhất
 * @param b - Log thứ hai
 * @returns Giá trị so sánh
 */
const compareLogsInGroup = (a: AdminNotificationLogItem, b: AdminNotificationLogItem): number => {
  const aPending = a.sendStatus === 'PENDING';
  const bPending = b.sendStatus === 'PENDING';
  if (aPending !== bPending) {
    return aPending ? -1 : 1;
  }
  if (aPending) {
    return getLogReferenceTime(a) - getLogReferenceTime(b) || a.id - b.id;
  }
  return getLogReferenceTime(b) - getLogReferenceTime(a) || b.id - a.id;
};

/**
 * Gom tất cả log cùng tháng/năm vào một bảng. Thứ tự: tháng hiện tại trước, các tháng trong năm
 * nay theo độ gần với hiện tại (tương lai gần ưu tiên), các năm khác (vd 2027) xuống dưới cùng.
 * @param logs - Danh sách log
 * @param now - Thời điểm hiện tại
 * @returns Các nhóm theo tháng
 */
const groupLogsByMonth = (logs: AdminNotificationLogItem[], now: Date): MonthGroup[] => {
  // Dedup theo id trước khi group để tránh duplicate key React
  const seen = new Set<number>();
  const uniqueLogs = logs.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });

  const groups = new Map<string, MonthGroup>();
  for (const item of uniqueLogs) {
    const { year, month } = getLogMonth(item);
    const key = `${year}-${month}`;
    const group = groups.get(key) ?? {
      year,
      month,
      label: `Tháng ${String(month).padStart(2, '0')}/${year}`,
      items: [],
    };
    group.items.push(item);
    groups.set(key, group);
  }

  const currentYear = now.getFullYear();
  const currentIndex = currentYear * 12 + now.getMonth();
  const rank = (g: MonthGroup) => {
    const diff = g.year * 12 + (g.month - 1) - currentIndex;
    return [g.year === currentYear ? 0 : 1, Math.abs(diff), diff >= 0 ? 0 : 1] as const;
  };

  return [...groups.values()]
    .toSorted((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      return ra[0] - rb[0] || ra[1] - rb[1] || ra[2] - rb[2];
    })
    .map((group) => ({
      ...group,
      items: group.items.toSorted(compareLogsInGroup),
    }));
};

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Thời gian gửi hiển thị: PENDING = mốc nhắc tiếp theo theo giờ đã cài, đã gửi = giờ của mốc đã gửi.
 * @param item - Log thông báo
 * @returns Chuỗi "HH:mm - dd/MM/yyyy"
 */
const formatSendTime = (item: AdminNotificationLogItem): string => {
  if (item.sendStatus === 'PENDING' && item.nextReminderAt) {
    return item.nextReminderAt;
  }
  const time = getLogReferenceTime(item);
  if (time === 0) {
    return '—';
  }
  const d = new Date(time);

  return `${pad2(d.getHours())}:${pad2(d.getMinutes())} - ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const formatMilestoneLabel = (daysBefore?: number | null): string => {
  if (daysBefore === null || daysBefore === undefined) {
    return 'Gửi thủ công';
  }
  return daysBefore === 0 ? 'Đúng ngày' : `Trước ${daysBefore} ngày`;
};

type StatCardsProps = {
  totalCount: number;
  giftPercentage: string;
  fallbackCount: number;
  failedCount: number;
};

const StatCards: React.FC<StatCardsProps> = (props) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#7D828A]">Đã gửi 7 ngày</div>
      <div className="mt-1 text-3xl font-extrabold text-[#23272D]">
        {props.totalCount > 0 ? props.totalCount.toLocaleString('vi-VN') : '3.912'}
      </div>
    </div>

    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#7D828A]">Gửi kèm gợi ý quà</div>
      <div className="mt-1 text-3xl font-extrabold text-[#23272D] tabular-nums">
        {props.giftPercentage}
      </div>
    </div>

    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#7D828A]">Gửi dự phòng (không kèm quà)</div>
      <div className="mt-1 text-3xl font-extrabold text-[#23272D]">{props.fallbackCount}</div>
    </div>

    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#7D828A]">Lỗi gửi</div>
      <div className="mt-1 text-3xl font-extrabold text-[#23272D]">{props.failedCount}</div>
    </div>
  </div>
);

type NotificationMonthTableProps = {
  items: AdminNotificationLogItem[];
  resendingId: number | null;
  updatingGiftId: number | null;
  onResend: (item: AdminNotificationLogItem) => void;
  onSelectLog: (item: AdminNotificationLogItem) => void;
  onToggleGift: (item: AdminNotificationLogItem) => void;
};

const NotificationMonthTable: React.FC<NotificationMonthTableProps> = (props) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-xs">
      <thead>
        <tr className="border-b border-[#ECE6DA] bg-[#FCF9F2] text-[11px] font-bold text-[#7D828A]">
          <th className="px-5 py-3.5">Tiêu đề thông báo</th>
          <th className="px-5 py-3.5">Người nhận</th>
          <th className="px-5 py-3.5">Kênh gửi</th>
          <th className="px-5 py-3.5">Thời gian</th>
          <th className="px-5 py-3.5">Quà</th>
          <th className="px-5 py-3.5">Trạng thái</th>
          <th className="px-5 py-3.5">Loại sự cố</th>
          <th className="px-5 py-3.5 text-right">Thao tác</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-[#F3EFE6] bg-white">
        {props.items.map((item, idx) => (
          <tr
            key={`log-${item.id}-${item.channel}-${item.sendStatus}-${idx}`}
            className="transition-colors hover:bg-[#FCF9F2]"
          >
            <td className="max-w-[260px] px-5 py-3.5 font-medium text-[#23272D]">
              <span className="line-clamp-2" title={item.title}>
                {formatEventTitle(item.title)}
              </span>
            </td>

            <td className="px-5 py-3.5 font-medium whitespace-nowrap text-[#23272D]">
              {item.targetEmail ?? '—'}
            </td>

            <td className="px-5 py-3.5 whitespace-nowrap text-[#4B5058]">
              {formatChannelLabel(item.channel)}
            </td>

            <td className="px-5 py-3.5 text-[11px] font-medium whitespace-nowrap text-[#23272D]">
              {formatSendTime(item)}
            </td>

            <td className="px-5 py-3.5 whitespace-nowrap">
              {item.eventId ? (
                <button
                  type="button"
                  disabled={props.updatingGiftId === item.eventId}
                  onClick={() => {
                    props.onToggleGift(item);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-50 ${
                    item.giftPrepared
                      ? 'bg-[#ECFDF5] text-[#15803D]'
                      : 'bg-[#F3EFE6] text-[#7D828A] hover:bg-[#ECE6DA]'
                  }`}
                >
                  {getGiftToggleLabel({
                    isUpdating: props.updatingGiftId === item.eventId,
                    giftPrepared: Boolean(item.giftPrepared),
                  })}
                </button>
              ) : (
                <span className="text-[#7D828A]">—</span>
              )}
            </td>

            <td className="px-5 py-3.5 whitespace-nowrap">
              {item.sendStatus === 'SENT' && (
                <span className="inline-block rounded-md bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                  Đã gửi
                </span>
              )}
              {item.sendStatus === 'SENT_WITH_FALLBACK' && (
                <span className="inline-block rounded-md bg-[#FDF3D8] px-2.5 py-0.5 text-[11px] font-bold text-[#7A5300]">
                  Gửi dự phòng
                </span>
              )}
              {item.sendStatus === 'FAILED' && (
                <span className="inline-block rounded-md bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#C83E3B]">
                  Thất bại
                </span>
              )}
              {item.sendStatus === 'MISSED' && (
                <span className="inline-block rounded-md bg-[#F3EFE6] px-2.5 py-0.5 text-[11px] font-bold text-[#7A5300]">
                  Đã quá giờ
                </span>
              )}
              {item.sendStatus === 'PENDING' && (
                <div className="flex flex-col gap-0.5">
                  <span className="inline-block rounded-md bg-[#F3EFE6] px-2.5 py-0.5 text-[11px] font-bold text-[#4B5058]">
                    Chờ gửi
                  </span>
                  <span className="text-[11px] font-semibold text-[#D95D4C]">
                    {computePendingCountdown(item)}
                  </span>
                </div>
              )}
            </td>

            <td className="max-w-[180px] px-5 py-3.5 text-[11px] font-semibold text-[#4B5058]">
              {resolveIssueType(item)}
            </td>

            <td className="px-5 py-3.5 text-right whitespace-nowrap">
              <div className="flex items-center justify-end gap-2">
                {item.sendStatus === 'FAILED' ? (
                  <button
                    type="button"
                    onClick={() => {
                      props.onResend(item);
                    }}
                    disabled={props.resendingId === item.id}
                    className="rounded-full bg-[#EF6B5B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#D95D4C] disabled:opacity-50"
                  >
                    {props.resendingId === item.id ? 'Đang gửi...' : 'Gửi lại'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      props.onSelectLog(item);
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full px-3 text-xs font-semibold text-[#EF6B5B] transition-colors hover:bg-[#FDE8E1]/60 hover:underline sm:min-h-0 sm:px-2"
                  >
                    Chi tiết
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

type NotificationTableProps = {
  isLoading: boolean;
  fetchError: string | null;
  logs: AdminNotificationLogItem[];
  resendingId: number | null;
  updatingGiftId: number | null;
  onResend: (item: AdminNotificationLogItem) => void;
  onSelectLog: (item: AdminNotificationLogItem) => void;
  onToggleGift: (item: AdminNotificationLogItem) => void;
};

const NotificationTable: React.FC<NotificationTableProps> = (props) => {
  if (props.isLoading) {
    return (
      <div className="p-12 text-center text-xs text-[#7D828A]">
        Đang tải dữ liệu nhật ký thông báo...
      </div>
    );
  }
  if (props.fetchError) {
    return <div className="p-8 text-center text-xs text-[#C83E3B]">{props.fetchError}</div>;
  }
  if (props.logs.length === 0) {
    return (
      <div className="p-12 text-center text-xs text-[#7D828A]">
        Không tìm thấy thông báo nào phù hợp với bộ lọc hiện tại.
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#ECE6DA]">
      {groupLogsByMonth(props.logs, new Date()).map((group) => (
        <section key={group.label}>
          <div className="flex items-center gap-2 bg-[#FCF9F2] px-5 py-2.5 text-xs font-bold text-[#23272D]">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#EF6B5B]" />
            <span>{group.label}</span>
            <span className="text-[11px] font-semibold text-[#7D828A]">
              ({group.items.length} thông báo)
            </span>
          </div>
          <NotificationMonthTable
            items={group.items}
            resendingId={props.resendingId}
            updatingGiftId={props.updatingGiftId}
            onResend={props.onResend}
            onSelectLog={props.onSelectLog}
            onToggleGift={props.onToggleGift}
          />
        </section>
      ))}
    </div>
  );
};

const SEND_STATUS_CLASS: Record<EventSendHistoryItem['sendStatus'], string> = {
  SENT: 'bg-[#ECFDF5] text-[#15803D]',
  SENT_WITH_FALLBACK: 'bg-[#FDF3D8] text-[#7A5300]',
  FAILED: 'bg-[#FEF2F2] text-[#C83E3B]',
};

const SEND_STATUS_LABEL: Record<EventSendHistoryItem['sendStatus'], string> = {
  SENT: 'Đã gửi',
  SENT_WITH_FALLBACK: 'Gửi dự phòng',
  FAILED: 'Lỗi gửi',
};

const EventSendHistory: React.FC<{ eventId: number }> = (props) => {
  const [history, setHistory] = useState<EventSendHistoryItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Tải lịch sử và tự làm mới mỗi 5s (và khi quay lại tab) để lần nhắc mới hiện ngay, không cần reload
  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      try {
        const res = await fetchEventSendHistory(props.eventId);
        if (active) {
          setHistory(Array.isArray(res?.items) ? res.items : []);
          setLoadError(null);
        }
      } catch (error: unknown) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Không thể tải lịch sử gửi');
        }
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadHistory();
      }
    };
    void loadHistory();
    const intervalId = setInterval(() => {
      void loadHistory();
    }, 5000);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [props.eventId]);

  // Mỗi mốc nhắc (ngày diễn ra + số ngày trước) là 1 lần nhắc; các kênh của cùng mốc dùng chung số lần
  const reminderKeys = [
    ...new Set(
      (history ?? [])
        .toSorted(
          (a, b) =>
            new Date(a.scheduledAt ?? a.sentAt ?? 0).getTime() -
            new Date(b.scheduledAt ?? b.sentAt ?? 0).getTime(),
        )
        .map((h) => `${h.occurrenceDate}:${h.daysBefore}`),
    ),
  ];
  const getReminderNumber = (h: EventSendHistoryItem) =>
    reminderKeys.indexOf(`${h.occurrenceDate}:${h.daysBefore}`) + 1;

  return (
    <div>
      <span className="font-semibold text-[#23272D]">
        Lịch sử các lần nhắc
        {history && history.length > 0
          ? ` (${reminderKeys.length} lần nhắc, ${history.length} lượt gửi)`
          : ''}
        :
      </span>
      {loadError && <p className="mt-1 text-[#C83E3B]">{loadError}</p>}
      {!loadError && !history && <p className="mt-1 text-[#7D828A]">Đang tải...</p>}
      {history?.length === 0 && (
        <p className="mt-1 rounded-xl border border-dashed border-[#ECE6DA] px-3 py-2 text-[#7D828A]">
          Chưa có lần nhắc nào cho sự kiện này.
        </p>
      )}
      {history && history.length > 0 && (
        <div className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-[#ECE6DA]">
          <table className="w-full text-left text-[11px]">
            <thead className="sticky top-0 bg-[#FCF9F2] text-[#7D828A]">
              <tr>
                <th className="px-3 py-2">Lần</th>
                <th className="px-3 py-2">Thời gian gửi</th>
                <th className="px-3 py-2">Mốc</th>
                <th className="px-3 py-2">Kênh</th>
                <th className="px-3 py-2">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE6]">
              {history.map((h) => (
                <tr key={h.id} title={h.lastError ?? undefined}>
                  <td className="px-3 py-1.5 font-bold whitespace-nowrap">
                    Lần {getReminderNumber(h)}
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    {new Date(h.scheduledAt ?? h.sentAt).toLocaleString('vi-VN')}
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    {formatMilestoneLabel(h.daysBefore)}
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap">{formatChannelLabel(h.channel)}</td>
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    <span
                      className={`rounded-md px-2 py-0.5 font-bold ${SEND_STATUS_CLASS[h.sendStatus]}`}
                    >
                      {SEND_STATUS_LABEL[h.sendStatus]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

type DetailModalProps = {
  item: AdminNotificationLogItem;
  onClose: () => void;
  onResend: (item: AdminNotificationLogItem) => void;
};

const DetailModal: React.FC<DetailModalProps> = ({ item, onClose, onResend }) => {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: click outside to close */}
      <button
        type="button"
        aria-label="Đóng hộp thoại chi tiết"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-xs"
      />

      <dialog
        open
        aria-modal="true"
        aria-label={`Chi tiết thông báo #${item.id}`}
        className="relative z-10 m-0 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#ECE6DA] bg-white p-4 text-[#23272D] shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ECE6DA] pb-3">
          <div className="min-w-0">
            <span className="text-xs font-bold tracking-wider text-[#EF6B5B] uppercase">
              Chi tiết thông báo #{item.id}
            </span>
            <h3 className="text-base font-bold text-[#23272D]">{item.title}</h3>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#7D828A] hover:bg-[#FCF9F2] hover:text-[#23272D]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#FCF9F2] p-3 sm:grid-cols-2">
            <div className="min-w-0">
              <span className="text-[#7D828A]">Người nhận:</span>
              <div className="font-semibold break-all text-[#23272D]">
                {item.targetEmail ?? 'tranghz2003@gmail.com'}
              </div>
            </div>
            <div className="min-w-0">
              <span className="text-[#7D828A]">Kênh gửi:</span>
              <div className="font-semibold text-[#23272D]">{formatChannelLabel(item.channel)}</div>
            </div>
            <div>
              <span className="text-[#7D828A]">Trạng thái:</span>
              <div>
                {item.sendStatus === 'SENT' && (
                  <span className="font-bold text-[#15803D]">Đã gửi (Thành công)</span>
                )}
                {item.sendStatus === 'SENT_WITH_FALLBACK' && (
                  <span className="font-bold text-[#7A5300]">Gửi dự phòng (Không kèm quà)</span>
                )}
                {item.sendStatus === 'FAILED' && (
                  <span className="font-bold text-[#C83E3B]">Thất bại (Lỗi phát tin)</span>
                )}
                {item.sendStatus === 'PENDING' && (
                  <div className="flex flex-col">
                    <span className="font-bold text-[#4B5058]">Chờ gửi (Đúng lịch hẹn)</span>
                    <span className="text-[11px] font-semibold text-[#D95D4C]">
                      {computePendingCountdown(item)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <span className="text-[#7D828A]">Thời gian gửi:</span>
              <div className="font-semibold text-[#23272D]">{formatSendTime(item)}</div>
            </div>
            <div>
              <span className="text-[#7D828A]">Ngày sự kiện:</span>
              <div className="font-semibold text-[#23272D]">
                {formatDisplayEventDate(item.eventDate)}
              </div>
            </div>
            <div>
              <span className="text-[#7D828A]">Cài đặt mốc nhắc:</span>
              <div className="font-semibold text-[#23272D]">
                {item.remindMilestones ?? 'Mặc định'}
              </div>
            </div>
            <div>
              <span className="text-[#7D828A]">Tiến độ nhắc nhở:</span>
              <div className="font-semibold text-[#23272D]">
                {item.totalReminders
                  ? `Còn ${item.remindersRemaining ?? 0}/${item.totalReminders} lần nhắc`
                  : '—'}
              </div>
            </div>
            <div>
              <span className="text-[#7D828A]">Lần nhắc tiếp theo:</span>
              <div className="font-semibold text-[#D95D4C]">{item.nextReminderAt ?? '—'}</div>
            </div>
          </div>

          <div>
            <span className="font-semibold text-[#7D828A]">Nội dung gửi:</span>
            <p className="mt-1 rounded-xl border border-[#ECE6DA] bg-white p-3 text-[#4B5058]">
              {item.body}
            </p>
          </div>

          {item.eventId ? <EventSendHistory eventId={item.eventId} /> : null}

          {item.lastError && (
            <div className="rounded-xl border border-[#C83E3B] bg-[#FEF2F2] p-3 text-[#C83E3B]">
              <span className="font-bold">Lỗi chi tiết:</span> {item.lastError}
            </div>
          )}

          {item.suggestedProducts && item.suggestedProducts.length > 0 && (
            <div>
              <span className="font-semibold text-[#EF6B5B]">
                Quà gợi ý ({item.suggestedProducts.length} món):
              </span>
              <div className="mt-1 space-y-1.5">
                {item.suggestedProducts.map((p, idx) => (
                  <div
                    key={p.id ?? idx}
                    className="flex items-center justify-between rounded-lg border border-[#ECE6DA] bg-[#FDE8E1] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[#23272D]">
                      {p.name ?? `Sản phẩm #${p.id}`}
                    </span>
                    {p.price && (
                      <span className="font-bold text-[#EF6B5B]">
                        {p.price.toLocaleString('vi-VN')} đ
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-[#ECE6DA] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-full border border-[#ECE6DA] bg-white px-4 py-2 text-xs font-semibold text-[#4B5058] hover:bg-[#FCF9F2]"
          >
            Đóng
          </button>
          {item.sendStatus === 'FAILED' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onResend(item);
              }}
              className="min-h-9 rounded-full bg-[#EF6B5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D95D4C]"
            >
              Gửi lại ngay
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
};

type TestScenario =
  | 'NORMAL'
  | 'EMAIL_FAILURE'
  | 'WEB_PUSH_FAILURE'
  | 'CATALOG_FALLBACK'
  | 'NO_GIFT'
  | 'MISSED';

type TestModalProps = {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  setEmail: (val: string) => void;
  channel: 'EMAIL' | 'WEB_PUSH';
  setChannel: (val: 'EMAIL' | 'WEB_PUSH') => void;
  title: string;
  setTitle: (val: string) => void;
  body: string;
  setBody: (val: string) => void;
  scenario: TestScenario;
  setScenario: (val: TestScenario) => void;
  isDispatching: boolean;
  errorMessage: string | null;
  onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
  onSubscribeLocal?: () => void;
  isSubscribingLocal?: boolean;
};

const TestModal: React.FC<TestModalProps> = (props) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        props.onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [props]);

  if (!props.isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: click outside to close */}
      <button
        type="button"
        aria-label="Đóng hộp thoại gửi thử nghiệm"
        onClick={props.onClose}
        className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-xs"
      />

      <dialog
        open
        aria-modal="true"
        aria-label="Gửi thông báo thử nghiệm"
        className="relative z-10 m-0 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#ECE6DA] bg-white p-5 text-[#23272D] shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#23272D]">Gửi thông báo thử nghiệm</h3>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={props.onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#7D828A] hover:bg-[#FCF9F2] hover:text-[#23272D]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {props.errorMessage && (
          <div className="mt-4 rounded-xl border border-[#C83E3B] bg-[#FEF2F2] p-3 text-xs text-[#C83E3B]">
            <div className="font-bold">Không thể gửi thông báo:</div>
            <div className="mt-1 leading-relaxed">{props.errorMessage}</div>
          </div>
        )}

        <form onSubmit={props.onSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label htmlFor="test-email-input" className="block text-xs font-bold text-[#23272D]">
              Email người nhận
            </label>
            <input
              id="test-email-input"
              type="email"
              required
              value={props.email}
              onChange={(e) => {
                props.setEmail(e.target.value);
              }}
              placeholder="Ví dụ: tranghz2003@gmail.com"
              className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base text-[#23272D] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
            />
            <p className="mt-1 text-[11px] text-[#7D828A]">
              Hệ thống sẽ chuyển phát nội dung tới tài khoản này.
            </p>
          </div>

          <div>
            <label htmlFor="channel-radio-group" className="block text-xs font-bold text-[#23272D]">
              Kênh gửi
            </label>
            <div id="channel-radio-group" className="mt-1.5 flex gap-2">
              {(['EMAIL', 'WEB_PUSH'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    props.setChannel(k);
                  }}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${
                    props.channel === k
                      ? 'bg-[#EF6B5B] text-white shadow-xs'
                      : 'border border-[#ECE6DA] bg-[#FCF9F2] text-[#4B5058] hover:bg-white'
                  }`}
                >
                  {k === 'EMAIL' ? 'Hộp thư Email' : 'Thông báo đẩy (Web Push)'}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <span className="block text-xs font-bold text-[#23272D]">Kịch bản test</span>
              <Select
                id="test-scenario"
                fullWidth
                ariaLabel="Kịch bản test"
                value={props.scenario}
                options={[
                  { value: 'NORMAL', label: 'Gửi bình thường' },
                  { value: 'EMAIL_FAILURE', label: 'Giả lập lỗi Email / SMTP' },
                  { value: 'WEB_PUSH_FAILURE', label: 'Giả lập lỗi Web Push / hết đăng ký' },
                  { value: 'CATALOG_FALLBACK', label: 'Giả lập Catalog lỗi, gửi dự phòng' },
                  { value: 'NO_GIFT', label: 'Giả lập không có quà gợi ý' },
                  { value: 'MISSED', label: 'Giả lập đã quá giờ nhắc' },
                ]}
                maxVisibleOptions={6}
                onChange={(value) => {
                  props.setScenario(value);
                }}
              />
            </div>

            {props.channel === 'WEB_PUSH' && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[#ECE6DA] bg-[#FDE8E1] p-3 text-[11px] text-[#EF6B5B]">
                <div>
                  Gửi thông báo đẩy (Web Push) tới thiết bị đã bật thông báo của{' '}
                  <strong className="text-[#EF6B5B]">{props.email || 'tài khoản này'}</strong>.
                </div>
                {props.onSubscribeLocal && (
                  <button
                    type="button"
                    onClick={props.onSubscribeLocal}
                    disabled={props.isSubscribingLocal}
                    className="self-start rounded-lg bg-[#EF6B5B] px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#D95D4C] disabled:opacity-50"
                  >
                    {props.isSubscribingLocal
                      ? 'Đang kích hoạt...'
                      : 'Kích hoạt Web Push trên máy này'}
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="test-title-input" className="block text-xs font-bold text-[#23272D]">
              Tiêu đề thông báo
            </label>
            <input
              id="test-title-input"
              type="text"
              required
              value={props.title}
              onChange={(e) => {
                props.setTitle(e.target.value);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base text-[#23272D] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
            />
          </div>

          <div>
            <label htmlFor="test-body-input" className="block text-xs font-bold text-[#23272D]">
              Nội dung chi tiết
            </label>
            <textarea
              id="test-body-input"
              required
              rows={3}
              value={props.body}
              onChange={(e) => {
                props.setBody(e.target.value);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base text-[#23272D] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
            />
          </div>

          <div className="mt-5 flex justify-end gap-2 border-t border-[#ECE6DA] pt-4">
            <button
              type="button"
              onClick={props.onClose}
              className="rounded-full border border-[#ECE6DA] bg-white px-4 py-2 text-xs font-semibold text-[#4B5058] hover:bg-[#FCF9F2]"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={props.isDispatching}
              className="rounded-full bg-[#EF6B5B] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#D95D4C] disabled:opacity-50"
            >
              {props.isDispatching ? 'Đang gửi...' : 'Gửi ngay'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
};

type CreateBroadcastModalProps = {
  isOpen: boolean;
  isCreating: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAdminBroadcastPayload) => Promise<void>;
};

/**
 * Returns the current Vietnam date (YYYY-MM-DD) and time (HH:mm) a few minutes ahead.
 * @returns Default schedule for a new bulk notification.
 */
const getDefaultBroadcastSchedule = (): { date: string; time: string } => {
  const soon = new Date(Date.now() + 5 * 60 * 1000);
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(soon);
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(soon);
  return { date, time };
};

const CreateBroadcastModal: React.FC<CreateBroadcastModalProps> = (props) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const minDate = getDefaultBroadcastSchedule().date;
  const [date, setDate] = useState(minDate);
  const [remindTime, setRemindTime] = useState(() => getDefaultBroadcastSchedule().time);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !props.isCreating) {
        props.onClose();
      }
    };
    if (props.isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [props]);

  if (!props.isOpen) {
    return null;
  }

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    try {
      await props.onSubmit({
        title: title.trim(),
        body: body.trim(),
        date,
        remindTime,
      });
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Không thể tạo thông báo hàng loạt.',
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Đóng tạo thông báo hàng loạt"
        onClick={props.onClose}
        disabled={props.isCreating}
        className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-xs"
      />
      <dialog
        open
        aria-modal="true"
        aria-label="Tạo thông báo hàng loạt"
        className="relative z-10 m-0 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#ECE6DA] bg-white p-5 text-[#23272D] shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-3">
          <div>
            <h3 className="text-base font-bold">Tạo thông báo hàng loạt</h3>
            <p className="mt-1 text-[11px] text-[#7D828A]">
              Đến giờ nhắc sẽ gửi đến tất cả tài khoản qua thông báo trong ứng dụng, Email và Web
              Push.
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={props.onClose}
            disabled={props.isCreating}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#7D828A] hover:bg-[#FCF9F2] disabled:opacity-50"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 rounded-xl border border-[#C83E3B] bg-[#FEF2F2] p-3 text-xs text-[#C83E3B]">
            {errorMessage}
          </div>
        )}

        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="mt-4 space-y-4 text-xs"
        >
          <div>
            <label htmlFor="broadcast-title" className="block font-bold">
              Tiêu đề
            </label>
            <input
              id="broadcast-title"
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
            />
          </div>
          <div>
            <label htmlFor="broadcast-body" className="block font-bold">
              Mô tả
            </label>
            <textarea
              id="broadcast-body"
              required
              maxLength={5000}
              rows={5}
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
              }}
              className="mt-1.5 w-full resize-y rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="broadcast-date" className="block font-bold">
                Ngày nhắc
              </label>
              <input
                id="broadcast-date"
                type="date"
                required
                min={minDate}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="broadcast-time" className="block font-bold">
                Giờ nhắc
              </label>
              <input
                id="broadcast-time"
                type="time"
                required
                value={remindTime}
                onChange={(event) => {
                  setRemindTime(event.target.value);
                }}
                className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-base focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden sm:text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#ECE6DA] pt-4">
            <button
              type="button"
              onClick={props.onClose}
              disabled={props.isCreating}
              className="rounded-full border border-[#ECE6DA] bg-white px-4 py-2 font-semibold text-[#4B5058] disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={props.isCreating}
              className="rounded-full bg-[#EF6B5B] px-5 py-2 font-semibold text-white hover:bg-[#D95D4C] disabled:opacity-50"
            >
              {props.isCreating ? 'Đang tạo...' : 'Tạo lịch nhắc'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
};

export const AdminNotificationLogsClient: React.FC = () => {
  const [logs, setLogs] = useState<AdminNotificationLogItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters
  const [channel, setChannel] = useState<NotificationChannel>('ALL');
  const [sendStatus, setSendStatus] = useState<NotificationSendStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);

  // Feedback banner
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modals state
  const [isTestModalOpen, setIsTestModalOpen] = useState<boolean>(false);
  const [isCreateBroadcastOpen, setIsCreateBroadcastOpen] = useState<boolean>(false);
  const [isCreatingBroadcast, setIsCreatingBroadcast] = useState<boolean>(false);
  const [selectedLog, setSelectedLog] = useState<AdminNotificationLogItem | null>(null);

  const { user } = useAuth();
  const [customEmail, setCustomEmail] = useState<string | null>(null);
  const testEmail = customEmail ?? user?.email ?? 'tranghz2003@gmail.com';
  const setTestEmail = (val: string) => {
    setCustomEmail(val);
  };

  // Test form states
  const [testChannel, setTestChannel] = useState<'EMAIL' | 'WEB_PUSH'>('EMAIL');
  const [testTitle, setTestTitle] = useState<string>('Còn 3 ngày: Sinh nhật mẹ yêu');
  const [testBody, setTestBody] = useState<string>(
    'GiGi đã gợi ý 3 món quà chuẩn gu cho Mẹ. Nhấn để chọn quà ngay!',
  );
  const [testScenario, setTestScenario] = useState<TestScenario>('NORMAL');
  const [isDispatchingTest, setIsDispatchingTest] = useState<boolean>(false);
  const [testModalError, setTestModalError] = useState<string | null>(null);

  const [isSubscribed, setIsSubscribed] = useState<boolean>(resolvePushNotificationGranted);
  const [isSubscribing, setIsSubscribing] = useState<boolean>(false);

  // Resend state
  const [resendingId, setResendingId] = useState<number | null>(null);
  const [updatingGiftId, setUpdatingGiftId] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<'EVENT' | 'BROADCAST'>('EVENT');
  const [isResendingAll, setIsResendingAll] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const handleSubscribeWebPush = async () => {
    setIsSubscribing(true);
    const emailToBind = testEmail;
    const currentUserId = typeof user?.id === 'number' ? user.id : Number(user?.id) || 1;
    try {
      const res = await subscribeToPushNotifications(currentUserId, emailToBind);
      if (res.success) {
        setIsSubscribed(true);
        setFeedback({
          type: 'success',
          message: `Đã kích hoạt Web Push trên trình duyệt này cho tài khoản ${emailToBind}! Giờ bạn có thể gửi thử nghiệm để nhận thông báo popup.`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: res.error ?? 'Không thể đăng ký Web Push trên trình duyệt này.',
        });
      }
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Lỗi khi kích hoạt Web Push'),
      });
    } finally {
      setIsSubscribing(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchLogs = async (silent = false) => {
      try {
        if (!silent) {
          setIsLoading(true);
        }
        setFetchError(null);
        const data = await fetchAdminNotificationLogs({
          // Danh sách này chỉ hiển thị nhắc sự kiện cá nhân; gửi hàng loạt nằm ở tab riêng
          scope: 'EVENT',
          channel,
          sendStatus,
          search: searchTerm,
          limit: 1000,
        });
        if (active) {
          setLogs(Array.isArray(data?.items) ? data.items : []);
          setTotal(typeof data?.total === 'number' ? data.total : 0);
        }
      } catch (error: unknown) {
        if (active && !silent) {
          setLogs([]);
          setFetchError(getErrorMessage(error, 'Không thể tải danh sách nhật ký'));
        }
      } finally {
        if (active && !silent) {
          setIsLoading(false);
        }
      }
    };
    void fetchLogs();

    // Tự động cập nhật logs mỗi 5 giây không giật màn hình, và ngay khi quay lại tab
    const intervalId = setInterval(() => {
      void fetchLogs(true);
    }, 5000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchLogs(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [channel, sendStatus, searchTerm, refreshTrigger]);

  const handleResend = async (item: AdminNotificationLogItem) => {
    try {
      setResendingId(item.id);
      const emailToUse = item.targetEmail ?? 'tranghz2003@gmail.com';
      const result = await resendNotification(item.id, emailToUse);
      setFeedback({
        type: 'success',
        message: result.message ?? `Đã gửi lại thành công tới ${emailToUse}`,
      });
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Lỗi khi gửi lại thông báo'),
      });
    } finally {
      setResendingId(null);
    }
  };

  const handleToggleGift = async (item: AdminNotificationLogItem) => {
    if (!item.eventId) {
      return;
    }
    try {
      setUpdatingGiftId(item.eventId);
      const nextValue = !item.giftPrepared;
      await updateEventGiftStatus(item.eventId, nextValue);
      setLogs((current) =>
        current.map((log) =>
          log.eventId === item.eventId ? { ...log, giftPrepared: nextValue } : log,
        ),
      );
      setFeedback({
        type: 'success',
        message: nextValue ? 'Đã đánh dấu sự kiện có quà.' : 'Đã bỏ đánh dấu quà của sự kiện.',
      });
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Không thể cập nhật trạng thái quà'),
      });
    } finally {
      setUpdatingGiftId(null);
    }
  };

  const safeLogs = Array.isArray(logs) ? logs : [];
  const visibleLogs = safeLogs.slice(
    (currentPage - 1) * NOTIFICATION_PAGE_SIZE,
    currentPage * NOTIFICATION_PAGE_SIZE,
  );
  const totalCount = total;
  const pageCount = Math.max(1, Math.ceil(totalCount / NOTIFICATION_PAGE_SIZE));
  const paginationItems = getPaginationItems(currentPage, pageCount);
  const firstItemIndex = totalCount === 0 ? 0 : (currentPage - 1) * NOTIFICATION_PAGE_SIZE + 1;
  const lastItemIndex = Math.min(currentPage * NOTIFICATION_PAGE_SIZE, totalCount);

  const sentCount = safeLogs.filter((l) => l.sendStatus === 'SENT').length;
  const fallbackCount = safeLogs.filter((l) => l.sendStatus === 'SENT_WITH_FALLBACK').length;
  const failedCount = safeLogs.filter((l) => l.sendStatus === 'FAILED').length;

  const handleResendAllFailed = async () => {
    const failedLogs = safeLogs.filter((l) => l.sendStatus === 'FAILED');
    if (failedLogs.length === 0) {
      setFeedback({
        type: 'success',
        message: 'Hiện không có thông báo nào bị lỗi để gửi lại.',
      });
      return;
    }

    setIsResendingAll(true);
    const results = await Promise.allSettled(
      failedLogs.map(
        async (item) =>
          await resendNotification(item.id, item.targetEmail ?? 'tranghz2003@gmail.com'),
      ),
    );
    const successCount = results.filter((r) => r.status === 'fulfilled').length;
    const errCount = results.filter((r) => r.status === 'rejected').length;

    setFeedback({
      type: successCount > 0 ? 'success' : 'error',
      message: `Đã gửi lại ${successCount}/${failedLogs.length} thông báo lỗi.${
        errCount > 0 ? ` (${errCount} lỗi)` : ''
      }`,
    });
    setIsResendingAll(false);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleSendTest = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTestModalError(null);
    if (!testEmail) {
      setTestModalError('Vui lòng nhập email người nhận');
      return;
    }

    try {
      setIsDispatchingTest(true);
      const res = await testDispatchNotification({
        targetEmail: testEmail,
        channel: testChannel,
        title: testTitle,
        body: testBody,
        actionUrl: '/trang-chu',
        scenario: testScenario,
      });

      if (res.success) {
        if (
          testChannel === 'WEB_PUSH' &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            const reg = await navigator.serviceWorker.ready;
            await reg.showNotification(testTitle, {
              body: testBody,
              icon: '/favicon.ico',
              badge: '/favicon.ico',
            });
          } catch {
            // fallback
          }
        }

        setFeedback({
          type: 'success',
          message: res.message ?? `Đã phát thông báo thành công tới ${testEmail}`,
        });
        setIsTestModalOpen(false);
      } else {
        const errorMsg =
          res.message ?? `Tài khoản ${testEmail} chưa kích hoạt thiết bị nhận Web Push nào!`;
        setTestModalError(errorMsg);
        setFeedback({
          type: 'error',
          message: errorMsg,
        });
      }
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: unknown) {
      const errText = getErrorMessage(error, 'Gửi thử nghiệm thất bại');
      setTestModalError(errText);
      setFeedback({
        type: 'error',
        message: errText,
      });
    } finally {
      setIsDispatchingTest(false);
    }
  };

  const handleTriggerCron = async () => {
    try {
      setIsLoading(true);
      // Chỉ gửi các mốc đã đến hạn; sự kiện tương lai giữ trạng thái PENDING
      const res = await triggerCronScan(false);
      setFeedback({
        type: 'success',
        message: `${res.message} (${res.logsCreated} thông báo mới được tạo).`,
      });
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Lỗi khi quét lịch nhắc'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateBroadcast = async (payload: CreateAdminBroadcastPayload) => {
    try {
      setIsCreatingBroadcast(true);
      const result = await createAdminBroadcast(payload);
      setFeedback({
        type: result.failedDeliveries > 0 ? 'error' : 'success',
        message:
          result.failedDeliveries > 0
            ? `${result.message} ${result.failedDeliveries} lượt gửi lỗi; xem trạng thái từng kênh trong danh sách người nhận.`
            : result.message,
      });
      setIsCreateBroadcastOpen(false);
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(error, 'Không thể tạo thông báo hàng loạt.'),
      });
      throw error;
    } finally {
      setIsCreatingBroadcast(false);
    }
  };

  const giftPercentage = totalCount > 0 ? `${Math.round((sentCount / totalCount) * 100)}%` : '94%';

  return (
    <div className="space-y-6">
      {/* Header and actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#23272D] sm:text-3xl">
            Quản lý thông báo
          </h1>
          <p className="mt-1 text-xs text-[#7D828A]">
            Theo dõi lịch sử gửi nhắc sự kiện, gửi hàng loạt và xử lý lỗi phát tin
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeView === 'BROADCAST' ? (
            <button
              type="button"
              onClick={() => {
                setIsCreateBroadcastOpen(true);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
            >
              Tạo thông báo hàng loạt
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  void handleSubscribeWebPush();
                }}
                disabled={isSubscribing}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#D95D4C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{getSubscribeButtonLabel(isSubscribing, isSubscribed)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleTriggerCron();
                }}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#D95D4C] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>Quét lịch nhắc ngay</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTestModalError(null);
                  setIsTestModalOpen(true);
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#D95D4C]"
              >
                <span>Gửi thông báo thử nghiệm</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setRefreshTrigger((prev) => prev + 1);
            }}
            title="Làm mới danh sách"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#7D828A] shadow-xs transition-colors hover:bg-[#FCF9F2] hover:text-[#23272D]"
          >
            <RefreshIcon size={14} />
          </button>
        </div>
      </div>

      {/* Alert feedback banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl px-4 py-3 text-xs font-medium shadow-xs ${
            feedback.type === 'success'
              ? 'border border-[#ECE6DA] bg-[#FDE8E1] text-[#EF6B5B]'
              : 'border border-[#C83E3B] bg-[#FEF2F2] text-[#C83E3B]'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => {
              setFeedback(null);
            }}
            className="ml-3 font-bold opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* View switch: nhắc sự kiện cá nhân | gửi hàng loạt */}
      <div className="inline-flex rounded-full border border-[#ECE6DA] bg-white p-1 shadow-xs">
        {(
          [
            { id: 'EVENT', label: 'Nhắc sự kiện' },
            { id: 'BROADCAST', label: 'Gửi hàng loạt' },
          ] as const
        ).map((view) => (
          <button
            key={view.id}
            type="button"
            onClick={() => {
              setActiveView(view.id);
            }}
            className={`min-h-9 rounded-full px-4 py-1.5 text-xs transition-colors sm:min-h-0 ${
              activeView === view.id
                ? 'bg-[#EF6B5B] font-bold text-white shadow-xs'
                : 'font-medium text-[#4B5058] hover:bg-[#FCF9F2]'
            }`}
          >
            {view.label}
          </button>
        ))}
      </div>

      {activeView === 'BROADCAST' && (
        <AdminBroadcastRunsPanel refreshTrigger={refreshTrigger} onFeedback={setFeedback} />
      )}

      {activeView === 'EVENT' && (
        <>
          {/* 4 Stat Cards */}
          <StatCards
            totalCount={totalCount}
            giftPercentage={giftPercentage}
            fallbackCount={fallbackCount}
            failedCount={failedCount}
          />

          {/* Info note banner */}
          <div className="flex items-center gap-1.5 text-xs text-[#7D828A]">
            <span>ⓘ</span>
            <span>
              Gửi dự phòng: Khi hệ thống gợi ý tạm bận, hệ thống vẫn gửi nhắc ngày kỷ niệm để không
              bỏ lỡ lịch hẹn.
            </span>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input pill */}
            <div className="relative w-full sm:w-72">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#7D828A]">
                <SearchIcon size={14} />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm email, sự kiện"
                className="h-10 w-full rounded-full border border-[#ECE6DA] bg-white pr-4 pl-9 text-base text-[#23272D] placeholder-[#7D828A] shadow-xs transition-colors hover:border-[#EF6B5B]/40 focus:border-[#EF6B5B] focus:outline-hidden sm:h-9 sm:text-xs"
              />
            </div>

            {/* Filter Pills & Retry All Button */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Status Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'Tất cả' },
                    { id: 'SENT', label: 'Đã gửi' },
                    { id: 'SENT_WITH_FALLBACK', label: 'Gửi dự phòng' },
                    { id: 'FAILED', label: 'Thất bại' },
                    { id: 'PENDING', label: 'Chờ gửi' },
                    { id: 'MISSED', label: 'Đã quá giờ' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSendStatus(s.id);
                      setCurrentPage(1);
                    }}
                    className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs transition-colors sm:min-h-0 ${
                      sendStatus === s.id
                        ? 'border border-[#EF6B5B] bg-[#FDE8E1] font-bold text-[#EF6B5B] shadow-xs'
                        : 'border border-[#ECE6DA] bg-white font-medium text-[#4B5058] hover:bg-[#FCF9F2]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Channel selector pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'IN_APP', 'EMAIL', 'WEB_PUSH'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setChannel(ch);
                      setCurrentPage(1);
                    }}
                    className={`min-h-9 rounded-full px-3 py-1.5 text-xs transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                      channel === ch
                        ? 'bg-[#23272D] font-bold text-white'
                        : 'bg-[#F3EFE6] text-[#7D828A] hover:bg-[#ECE6DA]'
                    }`}
                  >
                    {getChannelFilterLabel(ch)}
                  </button>
                ))}
              </div>

              {/* Action Button: Retry all failed */}
              <button
                type="button"
                onClick={() => {
                  void handleResendAllFailed();
                }}
                disabled={isResendingAll || failedCount === 0}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#23272D] shadow-xs transition-colors hover:bg-[#FCF9F2] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
              >
                <span>↻</span>
                <span>{isResendingAll ? 'Đang gửi lại...' : 'Gửi lại tất cả lỗi'}</span>
              </button>
            </div>
          </div>

          {/* Main Table Card */}
          <div className="overflow-hidden rounded-2xl border border-[#ECE6DA] bg-white shadow-xs">
            <NotificationTable
              isLoading={isLoading}
              fetchError={fetchError}
              logs={visibleLogs}
              resendingId={resendingId}
              updatingGiftId={updatingGiftId}
              onResend={(item) => {
                void handleResend(item);
              }}
              onSelectLog={(item) => {
                setSelectedLog(item);
              }}
              onToggleGift={(item) => {
                void handleToggleGift(item);
              }}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#ECE6DA] bg-white px-4 py-3 text-xs text-[#7D828A] sm:flex-row sm:items-center sm:justify-between">
            <span>
              Hiển thị {firstItemIndex}–{lastItemIndex} trong {totalCount.toLocaleString('vi-VN')}{' '}
              mục
            </span>
            <nav
              aria-label="Phân trang nhật ký thông báo"
              className="flex flex-wrap items-center gap-1"
            >
              <button
                type="button"
                aria-label="Trang trước"
                disabled={currentPage === 1}
                onClick={() => {
                  setCurrentPage((page) => page - 1);
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE6DA] disabled:opacity-40 sm:h-8 sm:w-8"
              >
                ‹
              </button>
              {paginationItems.map((page, index) =>
                page === 'ellipsis' ? (
                  <span key={`ellipsis-${index}`} className="px-1">
                    …
                  </span>
                ) : (
                  <button
                    key={page}
                    type="button"
                    aria-current={page === currentPage ? 'page' : undefined}
                    onClick={() => {
                      setCurrentPage(page);
                    }}
                    className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2 font-semibold sm:h-8 sm:min-w-8 ${
                      page === currentPage
                        ? 'bg-[#EF6B5B] text-white'
                        : 'border border-[#ECE6DA] bg-white text-[#4B5058] hover:bg-[#FCF9F2]'
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                type="button"
                aria-label="Trang sau"
                disabled={currentPage >= pageCount}
                onClick={() => {
                  setCurrentPage((page) => page + 1);
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE6DA] disabled:opacity-40 sm:h-8 sm:w-8"
              >
                ›
              </button>
            </nav>
          </div>
        </>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <DetailModal
          // Luôn hiển thị bản mới nhất của log (danh sách tự làm mới mỗi 5s)
          item={safeLogs.find((log) => log.id === selectedLog.id) ?? selectedLog}
          onClose={() => {
            setSelectedLog(null);
          }}
          onResend={(item) => {
            void handleResend(item);
          }}
        />
      )}

      {/* Test Dispatch Modal */}
      <TestModal
        isOpen={isTestModalOpen}
        onClose={() => {
          setTestModalError(null);
          setIsTestModalOpen(false);
        }}
        email={testEmail}
        setEmail={setTestEmail}
        channel={testChannel}
        setChannel={setTestChannel}
        title={testTitle}
        setTitle={setTestTitle}
        body={testBody}
        setBody={setTestBody}
        scenario={testScenario}
        setScenario={setTestScenario}
        isDispatching={isDispatchingTest}
        errorMessage={testModalError}
        onSubscribeLocal={() => {
          void handleSubscribeWebPush();
        }}
        isSubscribingLocal={isSubscribing}
        onSubmit={(e) => {
          void handleSendTest(e);
        }}
      />
      <CreateBroadcastModal
        key={isCreateBroadcastOpen ? 'open' : 'closed'}
        isOpen={isCreateBroadcastOpen}
        isCreating={isCreatingBroadcast}
        onClose={() => {
          setIsCreateBroadcastOpen(false);
        }}
        onSubmit={handleCreateBroadcast}
      />
    </div>
  );
};
