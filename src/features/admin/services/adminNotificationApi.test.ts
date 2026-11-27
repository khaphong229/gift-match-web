import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  fetchAdminNotificationLogs,
  resendNotification,
  testDispatchNotification,
  triggerCronScan,
} from './adminNotificationApi';

describe('AdminNotificationApi (M06 Multi-channel Notification Logs)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetchAdminNotificationLogs calls correct endpoint with query parameters', async () => {
    const mockResponse = {
      items: [
        {
          id: 1,
          userId: 1,
          targetEmail: 'tranghz@giftmatch.vn',
          title: 'Nhắc nhở ngày đặc biệt',
          body: 'Sắp tới sinh nhật',
          sendStatus: 'SENT',
          channel: 'EMAIL',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    };

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json:  async () => Promise.resolve(mockResponse),
    } as Response);
    vi.stubGlobal('fetch', fetchSpy);

    const result = await fetchAdminNotificationLogs({
      channel: 'EMAIL',
      sendStatus: 'SENT',
      search: 'tranghz',
      page: 1,
      limit: 20,
    });

    const [firstCall] = fetchSpy.mock.calls;
    const [calledUrl] = firstCall ?? [];
    expect(String(calledUrl)).toContain('/api/v1/admin/notification-logs');
    expect(String(calledUrl)).toContain('channel=EMAIL');
    expect(String(calledUrl)).toContain('sendStatus=SENT');
    expect(result.items[0]?.targetEmail).toBe('tranghz@giftmatch.vn');
  });

  it('resendNotification calls resend endpoint with target email', async () => {
    const mockRes = {
      success: true,
      message: 'Gửi lại thành công',
      log: { id: 6, sendStatus: 'SENT', targetEmail: 'tranghz@giftmatch.vn' },
    };

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json:  async () => Promise.resolve(mockRes),
    } as Response);
    vi.stubGlobal('fetch', fetchSpy);

    const result = await resendNotification(6, 'tranghz@giftmatch.vn');
    const [firstCall] = fetchSpy.mock.calls;
    const [calledUrl, calledOpts] = firstCall ?? [];

    expect(String(calledUrl)).toContain('/api/v1/admin/notification-logs/6/resend');
    expect((calledOpts as RequestInit)?.method).toBe('POST');
    expect(JSON.parse(String((calledOpts as RequestInit)?.body ?? '{}'))).toStrictEqual({
      customTargetEmail: 'tranghz@giftmatch.vn',
    });
    expect(result.success).toBeTruthy();
  });

  it('testDispatchNotification dispatches test reminder', async () => {
    const mockRes = {
      success: true,
      message: 'Đã gửi test',
      log: { id: 7, sendStatus: 'SENT' },
    };

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json:  async () => Promise.resolve(mockRes),
    } as Response);
    vi.stubGlobal('fetch', fetchSpy);

    const result = await testDispatchNotification({
      targetEmail: 'tranghz@giftmatch.vn',
      channel: 'EMAIL',
      title: 'Test dispatch',
      body: 'Test body',
    });

    const [firstCall] = fetchSpy.mock.calls;
    const [calledUrl] = firstCall ?? [];
    expect(String(calledUrl)).toContain('/api/v1/admin/notification-logs/test-dispatch');
    expect(result.success).toBeTruthy();
  });

  it('triggerCronScan triggers cron scan on server', async () => {
    const mockRes = {
      success: true,
      message: 'Quét thành công',
      scannedEventsCount: 4,
      triggeredCount: 2,
      logsCreated: 2,
    };

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json:  async () => Promise.resolve(mockRes),
    } as Response);
    vi.stubGlobal('fetch', fetchSpy);

    const result = await triggerCronScan(true);
    expect(result.scannedEventsCount).toBe(4);
    expect(result.triggeredCount).toBe(2);
  });
});
