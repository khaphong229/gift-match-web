import type { AxiosAdapter } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import {
  createAdminBroadcast,
  fetchBroadcastRuns,
  fetchAdminNotificationLogs,
  resendNotification,
  testDispatchNotification,
  triggerCronScan,
} from './adminNotificationApi';

const toUrlString = (input: string | URL | Request | undefined): string => {
  if (input === undefined || typeof input === 'string') {
    return input ?? '';
  }
  return input instanceof URL ? input.href : input.url;
};

const readBody = (init: RequestInit | undefined): string =>
  typeof init?.body === 'string' ? init.body : '{}';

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

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(Response.json(mockResponse));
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
    expect(toUrlString(calledUrl)).toContain('/api/v1/admin/notification-logs');
    expect(toUrlString(calledUrl)).toContain('channel=EMAIL');
    expect(toUrlString(calledUrl)).toContain('sendStatus=SENT');
    expect(result.items[0]?.targetEmail).toBe('tranghz@giftmatch.vn');
  });

  it('sends the saved access token to the protected reminder-service endpoints', async () => {
    const fetchSpy = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ items: [], total: 0 }));
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('window', {});
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === 'token' ? 'admin-access-token' : null),
    });

    await fetchAdminNotificationLogs();

    const requestInit = fetchSpy.mock.calls[0]?.[1];
    expect(new Headers(requestInit?.headers).get('Authorization')).toBe(
      'Bearer admin-access-token',
    );
  });

  it('resendNotification calls resend endpoint with target email', async () => {
    const mockRes = {
      success: true,
      message: 'Gửi lại thành công',
      log: { id: 6, sendStatus: 'SENT', targetEmail: 'tranghz@giftmatch.vn' },
    };

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(Response.json(mockRes));
    vi.stubGlobal('fetch', fetchSpy);

    const result = await resendNotification(6, 'tranghz@giftmatch.vn');
    const [firstCall] = fetchSpy.mock.calls;
    const calledUrl = toUrlString(firstCall?.[0]);
    const calledOpts = firstCall?.[1];

    expect(calledUrl).toContain('/api/v1/admin/notification-logs/6/resend');
    expect(calledOpts?.method).toBe('POST');
    expect(JSON.parse(readBody(calledOpts))).toStrictEqual({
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

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(Response.json(mockRes));
    vi.stubGlobal('fetch', fetchSpy);

    const result = await testDispatchNotification({
      targetEmail: 'tranghz@giftmatch.vn',
      channel: 'EMAIL',
      title: 'Test dispatch',
      body: 'Test body',
    });

    const [firstCall] = fetchSpy.mock.calls;
    const [calledUrl] = firstCall ?? [];
    expect(toUrlString(calledUrl)).toContain('/api/v1/admin/notification-logs/test-dispatch');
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

    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(Response.json(mockRes));
    vi.stubGlobal('fetch', fetchSpy);

    const result = await triggerCronScan(true);
    expect(result.scannedEventsCount).toBe(4);
    expect(result.triggeredCount).toBe(2);
  });

  it('creates an admin broadcast with all-channel delivery content', async () => {
    const mockResponse = {
      success: true,
      message: 'Đã tạo đợt gửi',
      runId: 'ADMIN_CUSTOM:123-1',
      targetUsers: 4,
      totalDeliveries: 12,
      failedDeliveries: 0,
    };
    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(Response.json(mockResponse));
    vi.stubGlobal('fetch', fetchSpy);

    const result = await createAdminBroadcast({
      title: 'Thông báo chung',
      body: 'Nội dung gửi tới mọi người',
      date: '2026-12-24',
      remindTime: '09:00',
    });

    const [request] = fetchSpy.mock.calls;
    const [requestUrl, requestInit] = request ?? [];
    expect(toUrlString(requestUrl)).toContain('/api/v1/admin/broadcasts');
    expect(requestInit?.method).toBe('POST');
    expect(JSON.parse(readBody(requestInit))).toStrictEqual({
      title: 'Thông báo chung',
      body: 'Nội dung gửi tới mọi người',
      date: '2026-12-24',
      remindTime: '09:00',
    });
    expect(result.totalDeliveries).toBe(12);
  });

  it('loads broadcast runs through the authenticated API client', async () => {
    const originalAdapter = axiosClient.defaults.adapter;
    const adapter = vi.fn<AxiosAdapter>(async (config) => {
      await Promise.resolve();
      return {
        data: {
          summary: {
            totalUsers: 3,
            checkinEnabledUsers: 2,
            holidayEnabledUsers: 1,
            inProgressRuns: 0,
            upcomingRuns: 1,
          },
          items: [],
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    });
    axiosClient.defaults.adapter = adapter;

    try {
      const result = await fetchBroadcastRuns();

      expect(adapter).toHaveBeenCalledOnce();
      expect(adapter.mock.calls[0]?.[0].url).toBe('/admin/broadcasts');
      expect(result.summary.totalUsers).toBe(3);
      expect(result.items).toStrictEqual([]);
    } finally {
      axiosClient.defaults.adapter = originalAdapter;
    }
  });
});
