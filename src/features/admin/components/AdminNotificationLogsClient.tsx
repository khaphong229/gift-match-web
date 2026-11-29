'use client';

import React, { useEffect, useState } from 'react';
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
    return 'border border-[#ECE6DA] bg-[#FDE8E1] text-[#D95D4C]';
  }
  if (ch === 'WEB_PUSH') {
    return 'border border-[#ECE6DA] bg-[#FDF3D8] text-[#7A5300]';
  }
  return 'border border-[#ECE6DA] bg-[#F3EFE6] text-[#7D828A]';
};

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message.length > 0 ? error.message : fallback;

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
          setLogs(data.items);
          setTotal(data.total);
        }
      } catch (error: unknown) {
        if (active) {
          setFetchError(getErrorMessage(error, 'Không thể tải danh sách nhật ký'));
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
        message: getErrorMessage(error, 'Lỗi khi gửi lại thông báo'),
      });
    } finally {
      setResendingId(null);
    }
  };

  // Handle test dispatch
  const handleSendTest = async (e: React.SyntheticEvent<HTMLFormElement>) => {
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
        message: getErrorMessage(error, 'Gửi thử nghiệm thất bại'),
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
        message: getErrorMessage(error, 'Lỗi khi quét lịch nhắc'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Metric counts
  const totalCount = total;
  const sentCount = logs.filter((l) => l.sendStatus === 'SENT').length;
  const fallbackCount = logs.filter((l) => l.sendStatus === 'SENT_WITH_FALLBACK').length;
  const failedCount = logs.filter((l) => l.sendStatus === 'FAILED').length;

  const renderTableContent = () => {
    if (isLoading) {
      return (
        <div className="p-12 text-center text-sm text-[#7D828A]">
          Đang tải dữ liệu nhật ký thông báo...
        </div>
      );
    }
    if (fetchError) {
      return <div className="p-8 text-center text-sm text-[#C83E3B]">{fetchError}</div>;
    }
    if (logs.length === 0) {
      return (
        <div className="p-12 text-center text-sm text-[#7D828A]">
          Không tìm thấy thông báo nào phù hợp với bộ lọc hiện tại.
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#23272D]">
          <thead className="border-b border-[#ECE6DA] bg-[#FCF9F2] text-[11px] font-bold tracking-wider text-[#7D828A] uppercase">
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
          <tbody className="divide-y divide-[#ECE6DA]">
            {logs.map((item) => (
              <tr key={item.id} className="transition hover:bg-[#FCF9F2]">
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <div className="font-bold text-[#23272D]">#{item.id}</div>
                  <div className="text-[10px] text-[#7D828A]">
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
                  <div className="font-semibold text-[#23272D]">
                    {item.targetEmail ?? 'tranghz@giftmatch.vn'}
                  </div>
                  <div className="text-[10px] text-[#7D828A]">User #{item.userId}</div>
                </td>

                <td className="max-w-xs px-4 py-3.5">
                  <div className="truncate font-bold text-[#23272D]" title={item.title}>
                    {item.title}
                  </div>
                  <div className="line-clamp-1 text-[11px] text-[#7D828A]" title={item.body}>
                    {item.body}
                  </div>
                  {item.suggestedProducts && item.suggestedProducts.length > 0 && (
                    <div className="mt-1 text-[10px] font-semibold text-[#D95D4C]">
                      🎁 Kèm {item.suggestedProducts.length} món quà từ SVC-2
                    </div>
                  )}
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap">
                  {item.sendStatus === 'SENT' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                      Thành công
                    </span>
                  )}
                  {item.sendStatus === 'SENT_WITH_FALLBACK' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-[#FDF3D8] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5300]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                      Fallback
                    </span>
                  )}
                  {item.sendStatus === 'FAILED' && (
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-[#FEF2F2] px-2.5 py-0.5 text-[10px] font-bold text-[#C83E3B]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#C83E3B]" />
                        Thất bại
                      </span>
                      {item.lastError && (
                        <div
                          className="max-w-[140px] truncate text-[9px] text-[#C83E3B]"
                          title={item.lastError}
                        >
                          {item.lastError}
                        </div>
                      )}
                    </div>
                  )}
                </td>

                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                  <span className="rounded-md bg-[#F3EFE6] px-2 py-0.5 text-[11px] font-bold text-[#23272D]">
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
                        ? 'bg-[#FEF2F2] text-[#C83E3B] hover:bg-[#C83E3B] hover:text-white'
                        : 'bg-[#F3EFE6] text-[#23272D] hover:bg-[#FDE8E1] hover:text-[#D95D4C]'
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
          <h1 className="text-2xl font-black tracking-tight text-[#23272D]">
            Nhật ký thông báo & Đẩy tin đa kênh
          </h1>
          <p className="text-sm text-[#7D828A]">
            Quản lý nhật ký gửi Web Push, Email nhắc quà 7/3/1 ngày kèm gợi ý quà tặng từ GiGi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleTriggerCron();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#ECE6DA] bg-[#FDE8E1] px-4 py-2.5 text-xs font-bold text-[#D95D4C] transition hover:bg-[#FAD6CB]"
          >
            <span>⚡</span>
            <span>Quét lịch nhắc ngay (Cron)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsTestModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EF6B5B] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#D95D4C]"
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
              ? 'border border-[#ECE6DA] bg-[#ECFDF5] text-[#15803D]'
              : 'border border-[#ECE6DA] bg-[#FEF2F2] text-[#C83E3B]'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => {
              setFeedback(null);
            }}
            className="text-xs font-bold opacity-70 hover:opacity-100"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
          <div className="text-xs font-semibold text-[#7D828A]">Tổng thông báo</div>
          <div className="mt-1 text-2xl font-black text-[#23272D]">{totalCount}</div>
          <div className="mt-1 text-[11px] text-[#7D828A]">Bao gồm Push, Email & In-app</div>
        </div>

        <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
          <div className="text-xs font-semibold text-[#15803D]">Gửi thành công</div>
          <div className="mt-1 text-2xl font-black text-[#15803D]">{sentCount}</div>
          <div className="mt-1 text-[11px] text-[#7D828A]">Kèm gợi ý 3–5 món quà</div>
        </div>

        <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
          <div className="text-xs font-semibold text-[#7A5300]">Gửi Fallback</div>
          <div className="mt-1 text-2xl font-black text-[#7A5300]">{fallbackCount}</div>
          <div className="mt-1 text-[11px] text-[#7D828A]">Khi Catalog SVC-2 offline</div>
        </div>

        <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
          <div className="text-xs font-semibold text-[#C83E3B]">Gửi lỗi / Thất bại</div>
          <div className="mt-1 text-2xl font-black text-[#C83E3B]">{failedCount}</div>
          <div className="mt-1 text-[11px] text-[#7D828A]">Có thể bấm Gửi lại</div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#ECE6DA] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Channel Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold tracking-wider text-[#7D828A] uppercase">
            Kênh:
          </span>
          {(['ALL', 'EMAIL', 'WEB_PUSH', 'IN_APP'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setChannel(c);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                channel === c
                  ? 'bg-[#EF6B5B] text-white'
                  : 'bg-[#FCF9F2] text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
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
          <span className="mr-1 text-xs font-bold tracking-wider text-[#7D828A] uppercase">
            Trạng thái:
          </span>
          {(['ALL', 'SENT', 'SENT_WITH_FALLBACK', 'FAILED'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSendStatus(s);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sendStatus === s
                  ? 'bg-[#EF6B5B] text-white'
                  : 'bg-[#FCF9F2] text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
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
            onChange={(e) => {
              setSearchTerm(e.target.value);
            }}
            placeholder="Tìm theo email (tranghz...), tiêu đề..."
            className="w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-xs text-[#23272D] placeholder-[#7D828A] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-hidden rounded-2xl border border-[#ECE6DA] bg-white">
        {renderTableContent()}
      </div>

      {/* Test Dispatch Modal */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#ECE6DA] bg-white p-6 text-[#23272D] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-4">
              <h3 className="text-lg font-bold text-[#23272D]">Gửi thông báo thử nghiệm</h3>
              <button
                type="button"
                onClick={() => {
                  setIsTestModalOpen(false);
                }}
                className="text-[#7D828A] hover:text-[#23272D]"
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
                  className="block text-xs font-bold text-[#23272D]"
                >
                  Email người nhận (User Account Email)
                </label>
                <input
                  id="test-email-input"
                  type="email"
                  required
                  value={testEmail}
                  onChange={(e) => {
                    setTestEmail(e.target.value);
                  }}
                  placeholder="Ví dụ: tranghz@giftmatch.vn"
                  className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-xs text-[#23272D] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden"
                />
                <p className="mt-1 text-[11px] text-[#7D828A]">
                  Hệ thống sẽ chuyển phát nội dung tới hòm thư này.
                </p>
              </div>

              <div>
                <label
                  htmlFor="channel-radio-group"
                  className="block text-xs font-bold text-[#23272D]"
                >
                  Kênh gửi
                </label>
                <div id="channel-radio-group" className="mt-1.5 flex gap-2">
                  {(['EMAIL', 'WEB_PUSH'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setTestChannel(k);
                      }}
                      className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                        testChannel === k
                          ? 'bg-[#EF6B5B] text-white'
                          : 'bg-[#FCF9F2] text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
                      }`}
                    >
                      {k === 'EMAIL' ? 'Hộp thư Email' : 'Web Push Notification'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="test-title-input"
                  className="block text-xs font-bold text-[#23272D]"
                >
                  Tiêu đề thông báo
                </label>
                <input
                  id="test-title-input"
                  type="text"
                  required
                  value={testTitle}
                  onChange={(e) => {
                    setTestTitle(e.target.value);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-xs text-[#23272D] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden"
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
                  value={testBody}
                  onChange={(e) => {
                    setTestBody(e.target.value);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 text-xs text-[#23272D] focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2 border-t border-[#ECE6DA] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsTestModalOpen(false);
                  }}
                  className="rounded-xl bg-[#F3EFE6] px-4 py-2 text-xs font-bold text-[#23272D] hover:bg-[#ECE6DA]"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isDispatchingTest}
                  className="rounded-xl bg-[#EF6B5B] px-5 py-2 text-xs font-bold text-white hover:bg-[#D95D4C] disabled:opacity-50"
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
