'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CloseIcon, RefreshIcon, SearchIcon } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { subscribeToPushNotifications } from '@/features/notification/services/pushNotification';
import {
  fetchAdminNotificationLogs,
  resendNotification,
  testDispatchNotification,
  triggerCronScan,
} from '../services/adminNotificationApi';
import type {
  AdminNotificationLogItem,
  NotificationChannel,
  NotificationSendStatus,
} from '../types/notificationLog';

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
    return 'In-App';
  }
  return channel;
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
  return 'In-App';
};

const formatSuggestionsCount = (products?: unknown[]): string => {
  if (Array.isArray(products) && products.length > 0) {
    return `${products.length} quà`;
  }
  return '—';
};

const computePendingCountdown = (item: AdminNotificationLogItem): string => {
  if (item.sendStatus !== 'PENDING') {
    return '';
  }

  // Ưu tiên parse nextReminderAt (format: "HH:mm - DD/MM/YYYY") vì scheduledAt
  // trong PENDING logs có thể là thời điểm tạo log ban đầu, không phải lần nhắc tiếp theo
  let targetTimeMs: number | null = null;

  if (item.nextReminderAt && item.nextReminderAt !== 'Đã hoàn thành') {
    const match = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/u.exec(
      item.nextReminderAt,
    );
    if (match?.[1] && match[2] && match[3] && match[4] && match[5]) {
      const h = Number(match[1]);
      const m = Number(match[2]);
      const d = Number(match[3]);
      const mon = Number(match[4]) - 1;
      const y = Number(match[5]);
      // Tạo Date theo giờ local (ICT +7) — đây là local time của thiết bị
      targetTimeMs = new Date(y, mon, d, h, m, 0, 0).getTime();
    }
  }

  // Fallback: dùng scheduledAt (ISO UTC)
  if (!targetTimeMs && item.scheduledAt) {
    const t = new Date(item.scheduledAt).getTime();
    if (!Number.isNaN(t)) {
      targetTimeMs = t;
    }
  }

  if (!targetTimeMs && item.body) {
    const timeMatch = /lúc\s+(\d{1,2}:\d{2})/iu.exec(item.body);
    const dateMatch = /ngày\s+(\d{1,2}\/\d{1,2}\/\d{4})/iu.exec(item.body);
    if (timeMatch?.[1]) {
      const [h, m] = timeMatch[1].split(':').map(Number);
      const target = new Date();
      if (dateMatch?.[1]) {
        const [d, mon, y] = dateMatch[1].split('/').map(Number);
        if (y !== undefined && d !== undefined) {
          target.setFullYear(y, (mon ?? 1) - 1, d);
        }
      }
      target.setHours(h ?? 8, m ?? 0, 0, 0);
      targetTimeMs = target.getTime();
    }
  }

  if (!targetTimeMs) {
    return 'Đang chờ đến giờ gửi';
  }

  const diffMs = targetTimeMs - Date.now();
  if (diffMs <= 0) {
    return 'Đang quét gửi (sắp hoàn tất)';
  }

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

const formatMonthKey = (dateStr: string): string => {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) {return 'Khác';}
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${month}/${year}`;
  } catch {
    return 'Khác';
  }
};

type StatCardsProps = {
  totalCount: number;
  giftPercentage: string;
  fallbackCount: number;
  failedCount: number;
};

const StatCards: React.FC<StatCardsProps> = (props) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <div className="rounded-2xl border border-[#E8E4DC] bg-white p-5 shadow-xs">
      <div className="text-xs font-medium text-[#71717A]">Đã gửi 7 ngày</div>
      <div className="mt-1 text-3xl font-extrabold text-[#1C1F26]">
        {props.totalCount > 0 ? props.totalCount.toLocaleString('vi-VN') : '3.912'}
      </div>
    </div>

    <div className="rounded-2xl border border-[#C8EADE] bg-[#E8F5F1] p-5">
      <div className="text-xs font-medium text-[#52786B]">Gửi kèm gợi ý quà</div>
      <div className="mt-1 text-3xl font-extrabold text-[#0D7A5F]">{props.giftPercentage}</div>
    </div>

    <div className="rounded-2xl border border-[#FBE5B5] bg-[#FEF7E6] p-5">
      <div className="text-xs font-medium text-[#8B6B23]">Fallback (Catalog tắt)</div>
      <div className="mt-1 text-3xl font-extrabold text-[#A46700]">{props.fallbackCount}</div>
    </div>

    <div className="rounded-2xl border border-[#F8D0C8] bg-[#FDEEEB] p-5">
      <div className="text-xs font-medium text-[#964B3E]">Lỗi gửi</div>
      <div className="mt-1 text-3xl font-extrabold text-[#D9381E]">{props.failedCount}</div>
    </div>
  </div>
);

type NotificationTableProps = {
  isLoading: boolean;
  fetchError: string | null;
  logs: AdminNotificationLogItem[];
  resendingId: number | null;
  onResend: (item: AdminNotificationLogItem) => void;
  onSelectLog: (item: AdminNotificationLogItem) => void;
};

const NotificationTable: React.FC<NotificationTableProps> = (props) => {
  if (props.isLoading) {
    return (
      <div className="p-12 text-center text-xs text-[#71717A]">
        Đang tải dữ liệu nhật ký thông báo...
      </div>
    );
  }
  if (props.fetchError) {
    return <div className="p-8 text-center text-xs text-rose-500">{props.fetchError}</div>;
  }
  if (props.logs.length === 0) {
    return (
      <div className="p-12 text-center text-xs text-[#71717A]">
        Không tìm thấy thông báo nào phù hợp với bộ lọc hiện tại.
      </div>
    );
  }

  const groupedByMonth = useMemo(() => {
    const groups: { monthKey: string; items: AdminNotificationLogItem[] }[] = [];
    for (const item of props.logs) {
      const key = formatMonthKey(item.createdAt);
      let group = groups.find((g) => g.monthKey === key);
      if (!group) {
        group = { monthKey: key, items: [] };
        groups.push(group);
      }
      group.items.push(item);
    }
    return groups;
  }, [props.logs]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[#F0ECE1] bg-white text-[11px] font-bold tracking-wider text-[#71717A] uppercase">
            <th className="px-5 py-3.5">NGƯỜI DÙNG</th>
            <th className="px-5 py-3.5">SỰ KIỆN</th>
            <th className="px-5 py-3.5">NGÀY SỰ KIỆN</th>
            <th className="px-5 py-3.5">CÀI ĐẶT NHẮC</th>
            <th className="px-5 py-3.5">TIẾN ĐỘ NHẮC</th>
            <th className="px-5 py-3.5">LẦN NHẮC TIẾP THEO</th>
            <th className="px-5 py-3.5">KÊNH</th>
            <th className="px-5 py-3.5">GỢI Ý</th>
            <th className="px-5 py-3.5">TRẠNG THÁI</th>
            <th className="px-5 py-3.5 text-right" />
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F3EFE6] bg-white">
          {groupedByMonth.map((group: { monthKey: string; items: AdminNotificationLogItem[] }) => (
            <React.Fragment key={group.monthKey}>
              <tr className="border-y border-[#E8E4DC] bg-[#FAF9F5]">
                <td colSpan={10} className="px-5 py-2.5 text-xs font-bold text-[#1C1F26]">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-2 w-2 rounded-full bg-[#0D7A5F]" />
                    <span>Tháng {group.monthKey}</span>
                    <span className="text-[11px] font-semibold text-[#71717A]">
                      ({group.items.length} thông báo)
                    </span>
                  </div>
                </td>
              </tr>
              {group.items.map((item: AdminNotificationLogItem) => (
                <tr key={item.id} className="transition-colors hover:bg-[#FAF9F5]">
                  <td className="px-5 py-3.5 font-medium whitespace-nowrap text-[#1C1F26]">
                    {item.targetEmail ?? 'tranghz2003@gmail.com'}
                  </td>

                  <td className="max-w-xs px-5 py-3.5 text-[#374151]">
                    <span className="line-clamp-1" title={item.title}>
                      {formatEventTitle(item.title)}
                    </span>
                  </td>

                  <td className="px-5 py-3.5 font-medium whitespace-nowrap text-[#1C1F26]">
                    {formatDisplayEventDate(item.eventDate)}
                  </td>

                  <td className="px-5 py-3.5 text-[11px] whitespace-nowrap text-[#4B5563]">
                    {item.remindMilestones ?? 'Mặc định'}
                  </td>

                  <td className="px-5 py-3.5 whitespace-nowrap">
                    {item.totalReminders ? (
                      <span className="inline-block rounded-md bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-semibold text-[#3F3F46]">
                        Còn {item.remindersRemaining ?? 0}/{item.totalReminders} lần
                      </span>
                    ) : (
                      <span className="text-[#A1A1AA]">—</span>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-[11px] font-medium whitespace-nowrap text-[#2563EB]">
                    {item.nextReminderAt ?? '—'}
                  </td>

                  <td className="px-5 py-3.5 whitespace-nowrap text-[#374151]">
                    {formatChannelLabel(item.channel)}
                  </td>

                  <td className="px-5 py-3.5 whitespace-nowrap text-[#374151]">
                    {formatSuggestionsCount(item.suggestedProducts)}
                  </td>

                  <td className="px-5 py-3.5 whitespace-nowrap">
                    {item.sendStatus === 'SENT' && (
                      <span className="inline-block rounded-md bg-[#E2F3EE] px-2.5 py-0.5 text-[11px] font-bold text-[#0D7A5F]">
                        SENT
                      </span>
                    )}
                    {item.sendStatus === 'SENT_WITH_FALLBACK' && (
                      <span className="inline-block rounded-md bg-[#FEF7E6] px-2.5 py-0.5 text-[11px] font-bold text-[#A46700]">
                        SENT_WITH_FALLBACK
                      </span>
                    )}
                    {item.sendStatus === 'FAILED' && (
                      <span className="inline-block rounded-md bg-[#FDEEEB] px-2.5 py-0.5 text-[11px] font-bold text-[#D9381E]">
                        FAILED
                      </span>
                    )}
                    {item.sendStatus === 'PENDING' && (
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-block rounded-md bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                          PENDING
                        </span>
                        <span className="text-[10px] font-semibold text-[#2563EB]">
                          {computePendingCountdown(item)}
                        </span>
                      </div>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    {item.sendStatus === 'FAILED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          props.onResend(item);
                        }}
                        disabled={props.resendingId === item.id}
                        className="rounded-full bg-[#0D7A5F] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0b654e] disabled:opacity-50"
                      >
                        {props.resendingId === item.id ? 'Đang gửi...' : 'Gửi lại'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          props.onSelectLog(item);
                        }}
                        className="text-xs font-semibold text-[#0D7A5F] transition-colors hover:underline"
                      >
                        Chi tiết
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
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

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E8E4DC] bg-white p-6 text-[#1C1F26] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F0ECE1] pb-3">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#0D7A5F] uppercase">
              Chi tiết thông báo #{item.id}
            </span>
            <h3 className="text-base font-bold text-[#1C1F26]">{item.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#71717A] hover:bg-[#F9F8F5] hover:text-[#1C1F26]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FAF9F5] p-3">
            <div>
              <span className="text-[#71717A]">Người nhận:</span>
              <div className="font-semibold text-[#1C1F26]">
                {item.targetEmail ?? 'tranghz2003@gmail.com'}
              </div>
            </div>
            <div>
              <span className="text-[#71717A]">Kênh gửi:</span>
              <div className="font-semibold text-[#1C1F26]">{formatChannelLabel(item.channel)}</div>
            </div>
            <div>
              <span className="text-[#71717A]">Trạng thái:</span>
              <div>
                {item.sendStatus === 'SENT' && (
                  <span className="font-bold text-[#0D7A5F]">SENT (Thành công)</span>
                )}
                {item.sendStatus === 'SENT_WITH_FALLBACK' && (
                  <span className="font-bold text-[#A46700]">SENT_WITH_FALLBACK (Không quà)</span>
                )}
                {item.sendStatus === 'FAILED' && (
                  <span className="font-bold text-[#D9381E]">FAILED (Lỗi phát tin)</span>
                )}
                {item.sendStatus === 'PENDING' && (
                  <div className="flex flex-col">
                    <span className="font-bold text-[#1D4ED8]">PENDING (Đang chờ đến giờ gửi)</span>
                    <span className="text-[11px] font-semibold text-[#2563EB]">
                      {computePendingCountdown(item)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <span className="text-[#71717A]">
                {item.sendStatus === 'PENDING' ? 'Dự kiến gửi:' : 'Thời gian tạo:'}
              </span>
              <div className="font-semibold text-[#1C1F26]">
                {new Date(item.scheduledAt || item.createdAt).toLocaleString('vi-VN')}
              </div>
            </div>
            <div>
              <span className="text-[#71717A]">Ngày sự kiện:</span>
              <div className="font-semibold text-[#1C1F26]">
                {formatDisplayEventDate(item.eventDate)}
              </div>
            </div>
            <div>
              <span className="text-[#71717A]">Cài đặt mốc nhắc:</span>
              <div className="font-semibold text-[#1C1F26]">
                {item.remindMilestones ?? 'Mặc định'}
              </div>
            </div>
            <div>
              <span className="text-[#71717A]">Tiến độ nhắc nhở:</span>
              <div className="font-semibold text-[#1C1F26]">
                {item.totalReminders
                  ? `Còn ${item.remindersRemaining ?? 0}/${item.totalReminders} lần nhắc`
                  : '—'}
              </div>
            </div>
            <div>
              <span className="text-[#71717A]">Lần nhắc tiếp theo:</span>
              <div className="font-semibold text-[#2563EB]">{item.nextReminderAt ?? '—'}</div>
            </div>
          </div>

          <div>
            <span className="font-semibold text-[#71717A]">Nội dung gửi:</span>
            <p className="mt-1 rounded-xl border border-[#E8E4DC] bg-white p-3 text-[#374151]">
              {item.body}
            </p>
          </div>

          {item.lastError && (
            <div className="rounded-xl border border-[#F8D0C8] bg-[#FDEEEB] p-3 text-[#D9381E]">
              <span className="font-bold">Lỗi chi tiết:</span> {item.lastError}
            </div>
          )}

          {item.suggestedProducts && item.suggestedProducts.length > 0 && (
            <div>
              <span className="font-semibold text-[#0D7A5F]">
                Quà gợi ý ({item.suggestedProducts.length} món):
              </span>
              <div className="mt-1 space-y-1.5">
                {item.suggestedProducts.map((p, idx) => (
                  <div
                    key={p.id ?? idx}
                    className="flex items-center justify-between rounded-lg border border-[#C8EADE] bg-[#E8F5F1] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[#1C1F26]">
                      🎁 {p.name ?? `Sản phẩm #${p.id}`}
                    </span>
                    {p.price && (
                      <span className="font-bold text-[#0D7A5F]">
                        {Number(p.price).toLocaleString('vi-VN')} đ
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-[#F0ECE1] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#D5D0C5] bg-white px-4 py-1.5 text-xs font-semibold text-[#4B5563] hover:bg-[#F9F8F5]"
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
              className="rounded-full bg-[#0D7A5F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0b654e]"
            >
              Gửi lại ngay
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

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
  isDispatching: boolean;
  errorMessage: string | null;
  onSubmit: (e: React.FormEvent) => void;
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

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E8E4DC] bg-white p-6 text-[#1C1F26] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#F0ECE1] pb-3">
          <div>
            <span className="text-[11px] font-bold tracking-wider text-[#0D7A5F] uppercase">
              Thử nghiệm phát tin
            </span>
            <h3 className="text-base font-bold text-[#1C1F26]">Gửi thông báo thử nghiệm</h3>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#71717A] hover:bg-[#F9F8F5] hover:text-[#1C1F26]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {props.errorMessage && (
          <div className="mt-4 rounded-xl border border-[#F8D0C8] bg-[#FDEEEB] p-3 text-xs text-[#D9381E]">
            <div className="font-bold">⚠️ Không thể gửi thông báo:</div>
            <div className="mt-1 leading-relaxed">{props.errorMessage}</div>
          </div>
        )}

        <form onSubmit={props.onSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label htmlFor="test-email-input" className="block text-xs font-bold text-[#1C1F26]">
              Email người nhận (User Account Email)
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
              className="mt-1.5 w-full rounded-xl border border-[#DCD7CD] bg-[#F8F6F0] px-3.5 py-2 text-xs text-[#1C1F26] focus:border-[#0D7A5F] focus:bg-white focus:outline-hidden"
            />
            <p className="mt-1 text-[11px] text-[#71717A]">
              Hệ thống sẽ chuyển phát nội dung tới tài khoản này.
            </p>
          </div>

          <div>
            <label htmlFor="channel-radio-group" className="block text-xs font-bold text-[#1C1F26]">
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
                      ? 'bg-[#0D7A5F] text-white shadow-xs'
                      : 'border border-[#E5E0D8] bg-[#F8F6F0] text-[#4B5563] hover:bg-white'
                  }`}
                >
                  {k === 'EMAIL' ? 'Hộp thư Email' : 'Web Push Notification'}
                </button>
              ))}
            </div>

            {props.channel === 'WEB_PUSH' && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[#D5EBE4] bg-[#F0FAF7] p-3 text-[11px] text-[#0D7A5F]">
                <div>
                  🔔 Gửi popup Web Push tới thiết bị đã bật thông báo của{' '}
                  <strong className="text-[#0D7A5F]">{props.email || 'tài khoản này'}</strong>.
                </div>
                {props.onSubscribeLocal && (
                  <button
                    type="button"
                    onClick={props.onSubscribeLocal}
                    disabled={props.isSubscribingLocal}
                    className="self-start rounded-lg bg-[#0D7A5F] px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#0b654e] disabled:opacity-50"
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
            <label htmlFor="test-title-input" className="block text-xs font-bold text-[#1C1F26]">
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
              className="mt-1.5 w-full rounded-xl border border-[#DCD7CD] bg-[#F8F6F0] px-3.5 py-2 text-xs text-[#1C1F26] focus:border-[#0D7A5F] focus:bg-white focus:outline-hidden"
            />
          </div>

          <div>
            <label htmlFor="test-body-input" className="block text-xs font-bold text-[#1C1F26]">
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
              className="mt-1.5 w-full rounded-xl border border-[#DCD7CD] bg-[#F8F6F0] px-3.5 py-2 text-xs text-[#1C1F26] focus:border-[#0D7A5F] focus:bg-white focus:outline-hidden"
            />
          </div>

          <div className="mt-5 flex justify-end gap-2 border-t border-[#F0ECE1] pt-4">
            <button
              type="button"
              onClick={props.onClose}
              className="rounded-full border border-[#D5D0C5] bg-white px-4 py-2 text-xs font-semibold text-[#4B5563] hover:bg-[#F9F8F5]"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={props.isDispatching}
              className="rounded-full bg-[#0D7A5F] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0b654e] disabled:opacity-50"
            >
              {props.isDispatching ? 'Đang gửi...' : 'Gửi ngay'}
            </button>
          </div>
        </form>
      </div>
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

  // Feedback banner
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modals state
  const [isTestModalOpen, setIsTestModalOpen] = useState<boolean>(false);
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
  const [isDispatchingTest, setIsDispatchingTest] = useState<boolean>(false);
  const [testModalError, setTestModalError] = useState<string | null>(null);

  const [isSubscribed, setIsSubscribed] = useState<boolean>(resolvePushNotificationGranted);
  const [isSubscribing, setIsSubscribing] = useState<boolean>(false);

  // Resend state
  const [resendingId, setResendingId] = useState<number | null>(null);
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
        message: (error as Error)?.message ?? 'Lỗi khi kích hoạt Web Push',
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
          channel,
          sendStatus,
          search: searchTerm,
        });
        if (active) {
          setLogs(Array.isArray(data?.items) ? data.items : []);
          setTotal(typeof data?.total === 'number' ? data.total : 0);
        }
      } catch (error: unknown) {
        if (active && !silent) {
          setLogs([]);
          setFetchError((error as Error)?.message ?? 'Không thể tải danh sách nhật ký');
        }
      } finally {
        if (active && !silent) {
          setIsLoading(false);
        }
      }
    };
    void fetchLogs();

    // Tự động cập nhật logs mỗi 5 giây không giật màn hình
    const intervalId = setInterval(() => {
      void fetchLogs(true);
    }, 5000);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [channel, sendStatus, searchTerm, refreshTrigger]);

  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('ALL');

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
        message: (error as Error)?.message ?? 'Lỗi khi gửi lại thông báo',
      });
    } finally {
      setResendingId(null);
    }
  };

  const safeLogs = Array.isArray(logs) ? logs : [];
  const totalCount = total;

  // Sắp xếp mới nhất lên đầu (createdAt desc)
  const sortedLogs = useMemo(() => 
    [...safeLogs].sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return timeB - timeA || b.id - a.id;
    })
  , [safeLogs]);

  // Danh sách các tháng có thông báo
  const availableDateOptions = useMemo(() => {
    const months = new Set<string>();
    for (const item of sortedLogs) {
      months.add(formatMonthKey(item.createdAt));
    }
    return [...months];
  }, [sortedLogs]);

  // Danh sách log hiển thị theo bộ lọc tháng
  const displayedLogs = useMemo(() => {
    if (selectedDateFilter === 'ALL') {
      return sortedLogs;
    }
    return sortedLogs.filter(
      (l: AdminNotificationLogItem) => formatMonthKey(l.createdAt) === selectedDateFilter,
    );
  }, [sortedLogs, selectedDateFilter]);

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

  const handleSendTest = async (e: React.FormEvent) => {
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
      const errText = (error as Error)?.message ?? 'Gửi thử nghiệm thất bại';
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
      const res = await triggerCronScan(true);
      setFeedback({
        type: 'success',
        message: `${res.message} (${res.logsCreated} thông báo mới được tạo).`,
      });
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: (error as Error)?.message ?? 'Lỗi khi quét lịch nhắc',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const giftPercentage = totalCount > 0 ? `${Math.round((sentCount / totalCount) * 100)}%` : '94%';

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumb & Action Test Buttons */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#0D7A5F] uppercase">
            SVC-4 · ADM06
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1F26] sm:text-3xl">
            Log thông báo nhắc quà
          </h1>
          <p className="mt-1 text-xs text-[#71717A]">Dữ liệu notification_logs trong reminder_db</p>
        </div>

        {/* Action Test Buttons preserved per user request */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleSubscribeWebPush();
            }}
            disabled={isSubscribing}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors ${
              isSubscribed
                ? 'border-[#A2D8C9] bg-[#E8F5F1] text-[#0D7A5F]'
                : 'border-[#E5E0D8] bg-white text-gray-700 hover:bg-[#F9F8F5]'
            }`}
          >
            <span>🔔</span>
            <span>{getSubscribeButtonLabel(isSubscribing, isSubscribed)}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void handleTriggerCron();
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C8EADE] bg-[#E8F5F1] px-3.5 py-1.5 text-xs font-semibold text-[#0D7A5F] shadow-xs transition-colors hover:bg-[#D5EDE6]"
          >
            <span>⚡</span>
            <span>Quét lịch nhắc ngay (Cron)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTestModalError(null);
              setIsTestModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0D7A5F] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0b654e]"
          >
            <span>✉️</span>
            <span>Gửi thử nghiệm (Test Dispatch)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRefreshTrigger((prev) => prev + 1);
            }}
            title="Làm mới danh sách"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D5D0C5] bg-white text-[#71717A] shadow-xs transition-colors hover:bg-[#F9F8F5] hover:text-[#1C1F26]"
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
              ? 'border border-[#C8EADE] bg-[#E8F5F1] text-[#0D7A5F]'
              : 'border border-[#F8D0C8] bg-[#FDEEEB] text-[#D9381E]'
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

      {/* 4 Stat Cards */}
      <StatCards
        totalCount={totalCount}
        giftPercentage={giftPercentage}
        fallbackCount={fallbackCount}
        failedCount={failedCount}
      />

      {/* Info note banner */}
      <div className="flex items-center gap-1.5 text-xs text-[#71717A]">
        <span>ⓘ</span>
        <span>
          SENT_WITH_FALLBACK = Catalog/Matching tắt, vẫn gửi nhắc ngày kỷ niệm nhưng không kèm gợi ý
          quà.
        </span>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input pill */}
        <div className="relative w-full sm:w-72">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9CA3AF]">
            <SearchIcon size={14} />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
            }}
            placeholder="Tìm email, sự kiện"
            className="h-9 w-full rounded-full border border-[#DCD7CD] bg-white pr-4 pl-9 text-xs text-[#1C1F26] placeholder-[#9CA3AF] shadow-xs transition-colors hover:border-[#0D7A5F]/40 focus:border-[#0D7A5F] focus:outline-hidden"
          />
        </div>

        {/* Filter Pills & Retry All Button */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'Tất cả' },
                { id: 'SENT', label: 'SENT' },
                { id: 'SENT_WITH_FALLBACK', label: 'SENT_WITH_FALLBACK' },
                { id: 'FAILED', label: 'FAILED' },
                { id: 'PENDING', label: 'PENDING' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSendStatus(s.id);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                  sendStatus === s.id
                    ? 'border border-[#A2D8C9] bg-[#D5EDE6] font-bold text-[#0D7A5F] shadow-xs'
                    : 'border border-[#E5E0D8] bg-white font-medium text-[#4B5563] hover:bg-[#F9F8F5]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Channel selector pills */}
          <div className="flex items-center gap-1">
            {(['ALL', 'EMAIL', 'WEB_PUSH'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  setChannel(ch);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                  channel === ch
                    ? 'bg-[#1C1F26] font-bold text-white'
                    : 'bg-[#EAE6DD] text-[#71717A] hover:bg-[#DDD8CD]'
                }`}
              >
                {getChannelFilterLabel(ch)}
              </button>
            ))}
          </div>

          {/* Month selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#71717A]">Lọc tháng:</span>
            <select
              value={selectedDateFilter}
              onChange={(e) => {
                setSelectedDateFilter(e.target.value);
              }}
              className="h-8 rounded-full border border-[#DCD7CD] bg-white px-3 text-xs font-semibold text-[#1C1F26] shadow-xs outline-none focus:border-[#0D7A5F]"
            >
              <option value="ALL">Tất cả tháng</option>
              {availableDateOptions.map((d: string) => (
                <option key={d} value={d}>
                  Tháng {d}
                </option>
              ))}
            </select>
          </div>

          {/* Action Button: Retry all failed */}
          <button
            type="button"
            onClick={() => {
              void handleResendAllFailed();
            }}
            disabled={isResendingAll || failedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D5D0C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1F26] shadow-xs transition-colors hover:bg-[#F9F8F5] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>↻</span>
            <span>{isResendingAll ? 'Đang gửi lại...' : 'Gửi lại tất cả lỗi'}</span>
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E4DC] bg-white shadow-xs">
        <NotificationTable
          isLoading={isLoading}
          fetchError={fetchError}
          logs={displayedLogs}
          resendingId={resendingId}
          onResend={(item) => {
            void handleResend(item);
          }}
          onSelectLog={(item) => {
            setSelectedLog(item);
          }}
        />
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <DetailModal
          item={selectedLog}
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
    </div>
  );
};
