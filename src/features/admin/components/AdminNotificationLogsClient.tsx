'use client';

import React, { useEffect, useState } from 'react';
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

const getChannelBadgeClass = (ch: string) => {
  if (ch === 'EMAIL') {
    return 'border border-blue-500/20 bg-blue-500/10 text-blue-400';
  }
  if (ch === 'WEB_PUSH') {
    return 'border border-purple-500/20 bg-purple-500/10 text-purple-400';
  }
  return 'bg-[#202530] text-[#A6ABB8]';
};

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
    return 'Web Push: Đã bật trên máy này';
  }
  return 'Bật Web Push trên máy này';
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

  // Action status message
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Modals state
  const [isTestModalOpen, setIsTestModalOpen] = useState<boolean>(false);
  const [testEmail, setTestEmail] = useState<string>('tranghz@giftmatch.vn');
  const [testChannel, setTestChannel] = useState<'EMAIL' | 'WEB_PUSH'>('EMAIL');
  const [testTitle, setTestTitle] = useState<string>('Còn 3 ngày: Sinh nhật mẹ yêu');
  const [testBody, setTestBody] = useState<string>(
    'GiGi đã gợi ý 3 món quà chuẩn gu cho Mẹ. Nhấn để chọn quà ngay!',
  );
  const [isDispatchingTest, setIsDispatchingTest] = useState<boolean>(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean>(resolvePushNotificationGranted);
  const [isSubscribing, setIsSubscribing] = useState<boolean>(false);

  const handleSubscribeWebPush = async () => {
    setIsSubscribing(true);
    try {
      const res = await subscribeToPushNotifications(1);
      if (res.success) {
        setIsSubscribed(true);
        setFeedback({
          type: 'success',
          message:
            'Đã kích hoạt Web Push trên trình duyệt này! Giờ bạn có thể gửi thử nghiệm để nhận thông báo popup.',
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

  // Resend state
  const [resendingId, setResendingId] = useState<number | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const fetchLogs = async () => {
      try {
        setIsLoading(true);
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
        if (active) {
          setLogs([]);
          setFetchError((error as Error)?.message ?? 'Không thể tải danh sách nhật ký');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void fetchLogs();
    return () => {
      active = false;
    };
  }, [channel, sendStatus, searchTerm, refreshTrigger]);

  // Handle re-send failed notification
  const handleResend = async (item: AdminNotificationLogItem) => {
    try {
      setResendingId(item.id);
      const emailToUse = item.targetEmail ?? 'tranghz@giftmatch.vn';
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

  // Handle test dispatch
  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail) {
      setFeedback({
        type: 'error',
        message: 'Vui lòng nhập email người nhận',
      });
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
      setFeedback({
        type: 'success',
        message: res.message ?? `Đã gửi thử nghiệm thành công tới ${testEmail}`,
      });
      setIsTestModalOpen(false);
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: unknown) {
      setFeedback({
        type: 'error',
        message: (error as Error)?.message ?? 'Gửi thử nghiệm thất bại',
      });
    } finally {
      setIsDispatchingTest(false);
    }
  };

  // Handle manual trigger cron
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

  // Metric counts
  const safeLogs = Array.isArray(logs) ? logs : [];
  const totalCount = total;
  const sentCount = safeLogs.filter((l) => l.sendStatus === 'SENT').length;
  const fallbackCount = safeLogs.filter((l) => l.sendStatus === 'SENT_WITH_FALLBACK').length;
  const failedCount = safeLogs.filter((l) => l.sendStatus === 'FAILED').length;

  const renderTableContent = () => {
    if (isLoading) {
      return (
        <div className="p-12 text-center text-sm text-[#A6ABB8]">
          Đang tải dữ liệu nhật ký thông báo...
        </div>
      );
    }
    if (fetchError) {
      return <div className="p-8 text-center text-sm text-rose-400">{fetchError}</div>;
    }
    if (safeLogs.length === 0) {
      return (
        <div className="p-12 text-center text-sm text-[#A6ABB8]">
          Không tìm thấy thông báo nào phù hợp với bộ lọc hiện tại.
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#CBD5E1]">
          <thead className="border-b border-[#2A2E39] bg-[#13161C] text-[11px] font-bold tracking-wider text-[#8E95A5] uppercase">
            <tr>
              <th className="px-4 py-3.5">ID / Thời gian</th>
              <th className="px-4 py-3.5">Kênh</th>
              <th className="px-4 py-3.5">Email người nhận</th>
              <th className="px-4 py-3.5">Nội dung thông báo</th>
              <th className="px-4 py-3.5">Trạng thái gửi</th>
              <th className="px-4 py-3.5 text-center">Gửi lại (Retry)</th>
              <th className="px-4 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2E39]">
            {safeLogs.map((item) => (
              <tr key={item.id} className="transition hover:bg-[#1D212A]">
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <div className="font-bold text-white">#{item.id}</div>
                  <div className="text-[10px] text-[#6F768A]">
                    {new Date(item.createdAt).toLocaleString('vi-VN')}
                  </div>
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap">
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${getChannelBadgeClass(
                      item.channel,
                    )}`}
                  >
                    {item.channel}
                  </span>
                </td>

                <td className="px-4 py-3.5">
                  <div className="font-semibold text-white">
                    {item.targetEmail ?? 'tranghz@giftmatch.vn'}
                  </div>
                  <div className="text-[10px] text-[#8E95A5]">User #{item.userId}</div>
                </td>

                <td className="max-w-xs px-4 py-3.5">
                  <div className="truncate font-bold text-white" title={item.title}>
                    {item.title}
                  </div>
                  <div className="line-clamp-1 text-[11px] text-[#A6ABB8]" title={item.body}>
                    {item.body}
                  </div>
                  {item.suggestedProducts && item.suggestedProducts.length > 0 && (
                    <div className="mt-1 text-[10px] text-[#10B981]">
                      🎁 Kèm {item.suggestedProducts.length} món quà từ SVC-2
                    </div>
                  )}
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap">
                  {item.sendStatus === 'SENT' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#10B981]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                      Thành công
                    </span>
                  )}
                  {item.sendStatus === 'SENT_WITH_FALLBACK' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B544]/30 bg-[#F2B544]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#F2B544]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F2B544]" />
                      Fallback
                    </span>
                  )}
                  {item.sendStatus === 'FAILED' && (
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-bold text-rose-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                        Thất bại
                      </span>
                      {item.lastError && (
                        <div
                          className="max-w-[140px] truncate text-[9px] text-rose-400/80"
                          title={item.lastError}
                        >
                          {item.lastError}
                        </div>
                      )}
                    </div>
                  )}
                </td>

                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className="rounded-md bg-[#202530] px-2 py-0.5 text-[11px] font-bold text-[#CBD5E1]">
                    {item.retryCount ?? 0} lần
                  </span>
                </td>

                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      void handleResend(item);
                    }}
                    disabled={resendingId === item.id}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      item.sendStatus === 'FAILED'
                        ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white'
                        : 'bg-[#202530] text-[#A6ABB8] hover:bg-[#2A2E39] hover:text-white'
                    }`}
                  >
                    {resendingId === item.id ? 'Đang gửi...' : 'Gửi lại'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Nhật ký thông báo & Đẩy tin đa kênh
          </h1>
          <p className="text-sm text-[#A6ABB8]">
            Quản lý nhật ký gửi Web Push, Email nhắc quà 7/3/1 ngày kèm gợi ý quà tặng từ GiGi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleSubscribeWebPush();
            }}
            disabled={isSubscribing}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
              isSubscribed
                ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#0D7A5F]/40 bg-[#0D7A5F]/10 px-4 py-2.5 text-xs font-bold text-[#10B981] transition hover:bg-[#0D7A5F]/20"
          >
            <span>⚡</span>
            <span>Quét lịch nhắc ngay (Cron)</span>
          </button>

          <button
            type="button"
            onClick={() => setIsTestModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0D7A5F] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#0D7A5F]/20 transition hover:bg-[#0b654e]"
          >
            <span>✉️</span>
            <span>Gửi thử nghiệm (Test Dispatch)</span>
          </button>
        </div>
      </div>

      {/* Alert feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl p-4 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]'
              : 'border border-rose-500/30 bg-rose-500/10 text-rose-400'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold opacity-70 hover:opacity-100"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#2A2E39] bg-[#171A21] p-4">
          <div className="text-xs font-semibold text-[#8E95A5]">Tổng thông báo</div>
          <div className="mt-1 text-2xl font-black text-white">{totalCount}</div>
          <div className="mt-1 text-[11px] text-[#A6ABB8]">Bao gồm Push, Email & In-app</div>
        </div>

        <div className="rounded-2xl border border-[#2A2E39] bg-[#171A21] p-4">
          <div className="text-xs font-semibold text-[#10B981]">Gửi thành công</div>
          <div className="mt-1 text-2xl font-black text-[#10B981]">{sentCount}</div>
          <div className="mt-1 text-[11px] text-[#A6ABB8]">Kèm gợi ý 3–5 món quà</div>
        </div>

        <div className="rounded-2xl border border-[#2A2E39] bg-[#171A21] p-4">
          <div className="text-xs font-semibold text-[#F2B544]">Gửi Fallback</div>
          <div className="mt-1 text-2xl font-black text-[#F2B544]">{fallbackCount}</div>
          <div className="mt-1 text-[11px] text-[#A6ABB8]">Khi Catalog SVC-2 offline</div>
        </div>

        <div className="rounded-2xl border border-[#2A2E39] bg-[#171A21] p-4">
          <div className="text-xs font-semibold text-rose-400">Gửi lỗi / Thất bại</div>
          <div className="mt-1 text-2xl font-black text-rose-400">{failedCount}</div>
          <div className="mt-1 text-[11px] text-[#A6ABB8]">Có thể bấm Gửi lại</div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#2A2E39] bg-[#171A21] p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Channel Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold tracking-wider text-[#6F768A] uppercase">
            Kênh:
          </span>
          {(['ALL', 'EMAIL', 'WEB_PUSH', 'IN_APP'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setChannel(c)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                channel === c
                  ? 'bg-[#0D7A5F] text-white'
                  : 'bg-[#202530] text-[#A6ABB8] hover:bg-[#2A2E39] hover:text-white'
              }`}
            >
              {c === 'ALL' && 'Tất cả'}
              {c === 'EMAIL' && 'Email'}
              {c === 'WEB_PUSH' && 'Web Push'}
              {c === 'IN_APP' && 'In-App'}
            </button>
          ))}
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold tracking-wider text-[#6F768A] uppercase">
            Trạng thái:
          </span>
          {(['ALL', 'SENT', 'SENT_WITH_FALLBACK', 'FAILED'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSendStatus(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sendStatus === s
                  ? 'bg-[#0D7A5F] text-white'
                  : 'bg-[#202530] text-[#A6ABB8] hover:bg-[#2A2E39] hover:text-white'
              }`}
            >
              {s === 'ALL' && 'Tất cả'}
              {s === 'SENT' && 'Thành công'}
              {s === 'SENT_WITH_FALLBACK' && 'Fallback'}
              {s === 'FAILED' && 'Thất bại'}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="w-full lg:w-64">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo email (tranghz...), tiêu đề..."
            className="w-full rounded-xl border border-[#2A2E39] bg-[#0E1117] px-3.5 py-2 text-xs text-white placeholder-[#6F768A] focus:border-[#0D7A5F] focus:outline-hidden"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-hidden rounded-2xl border border-[#2A2E39] bg-[#171A21]">
        {renderTableContent()}
      </div>

      {/* Test Dispatch Modal */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#2A2E39] bg-[#171A21] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A2E39] pb-4">
              <h3 className="text-lg font-bold">Gửi thông báo thử nghiệm</h3>
              <button
                type="button"
                onClick={() => setIsTestModalOpen(false)}
                className="text-[#8E95A5] hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                void handleSendTest(e);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor="test-email-input"
                  className="block text-xs font-bold text-[#CBD5E1]"
                >
                  Email người nhận (User Account Email)
                </label>
                <input
                  id="test-email-input"
                  type="email"
                  required
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Ví dụ: tranghz@giftmatch.vn"
                  className="mt-1.5 w-full rounded-xl border border-[#2A2E39] bg-[#0E1117] px-3.5 py-2 text-xs text-white focus:border-[#0D7A5F] focus:outline-hidden"
                />
                <p className="mt-1 text-[11px] text-[#8E95A5]">
                  Hệ thống sẽ chuyển phát nội dung tới hòm thư này.
                </p>
              </div>

              <div>
                <label
                  htmlFor="channel-radio-group"
                  className="block text-xs font-bold text-[#CBD5E1]"
                >
                  Kênh gửi
                </label>
                <div id="channel-radio-group" className="mt-1.5 flex gap-2">
                  {(['EMAIL', 'WEB_PUSH'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTestChannel(k)}
                      className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                        testChannel === k
                          ? 'bg-[#0D7A5F] text-white'
                          : 'bg-[#202530] text-[#A6ABB8] hover:bg-[#2A2E39]'
                      }`}
                    >
                      {k === 'EMAIL' ? 'Hộp thư Email' : 'Web Push Notification'}
                    </button>
                  ))}
                </div>

                {testChannel === 'WEB_PUSH' && (
                  <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <div className="flex items-center justify-between font-bold">
                      <span>🔔 Nhận thông báo trên thiết bị này:</span>
                      <button
                        type="button"
                        onClick={() => {
                          void handleSubscribeWebPush();
                        }}
                        disabled={isSubscribing}
                        className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-black transition hover:bg-amber-400"
                      >
                        {isSubscribed ? '✓ Đã kích hoạt' : 'Bật Web Push cho máy này'}
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-amber-300/80">
                      Web Push gửi trực tiếp tới máy tính/điện thoại qua Service Worker. Cần bấm Cho
                      phép thông báo để nhận popup.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="test-title-input"
                  className="block text-xs font-bold text-[#CBD5E1]"
                >
                  Tiêu đề thông báo
                </label>
                <input
                  id="test-title-input"
                  type="text"
                  required
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#2A2E39] bg-[#0E1117] px-3.5 py-2 text-xs text-white focus:border-[#0D7A5F] focus:outline-hidden"
                />
              </div>

              <div>
                <label htmlFor="test-body-input" className="block text-xs font-bold text-[#CBD5E1]">
                  Nội dung chi tiết
                </label>
                <textarea
                  id="test-body-input"
                  required
                  rows={3}
                  value={testBody}
                  onChange={(e) => setTestBody(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#2A2E39] bg-[#0E1117] px-3.5 py-2 text-xs text-white focus:border-[#0D7A5F] focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2 border-t border-[#2A2E39] pt-4">
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(false)}
                  className="rounded-xl bg-[#202530] px-4 py-2 text-xs font-bold text-[#A6ABB8] hover:bg-[#2A2E39] hover:text-white"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isDispatchingTest}
                  className="rounded-xl bg-[#0D7A5F] px-5 py-2 text-xs font-bold text-white hover:bg-[#0b654e] disabled:opacity-50"
                >
                  {isDispatchingTest ? 'Đang gửi...' : 'Gửi ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
