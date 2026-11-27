import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { notificationApi } from './notificationApi';

vi.mock(import('@/libs/AxiosClient'), () => ({
  axiosClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe(notificationApi, () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches notifications with category params', async () => {
    const mockData = {
      items: [{ id: 1, title: 'Nhắc sự kiện' }],
      total: 1,
      unreadCount: 1,
    };
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: mockData });

    const result = await notificationApi.getNotifications({ category: 'REMINDER' });
    expect(axiosClient.get).toHaveBeenCalledWith('/v1/notifications', {
      params: { category: 'REMINDER' },
    });
    expect(result).toStrictEqual(mockData);
  });

  it('marks a notification as read via PATCH', async () => {
    const mockUpdated = { id: 1, isRead: true };
    vi.mocked(axiosClient.patch).mockResolvedValueOnce({ data: mockUpdated });

    const result = await notificationApi.markAsRead(1);
    expect(axiosClient.patch).toHaveBeenCalledWith('/v1/notifications/1/read', null, {
      params: { userId: 5 },
    });
    expect(result).toStrictEqual(mockUpdated);
  });

  it('updates notification settings via PUT', async () => {
    const payload = { remindEvent7Days: false };
    const mockResponse = { ...payload, accountSecurity: true };
    vi.mocked(axiosClient.put).mockResolvedValueOnce({ data: mockResponse });

    const result = await notificationApi.updateSettings(payload);
    expect(axiosClient.put).toHaveBeenCalledWith('/v1/notifications/settings', payload, {
      params: { userId: 5 },
    });
    expect(result).toStrictEqual(mockResponse);
  });
});
