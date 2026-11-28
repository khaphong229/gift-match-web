import { afterEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { notificationApi } from './notificationApi';

describe('notification API service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches notifications with category params', async () => {
    const mockData = {
      items: [{ id: 1, title: 'Nhắc sự kiện' }],
      total: 1,
      unreadCount: 1,
    };
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockData });

    const result = await notificationApi.getNotifications({ category: 'REMINDER' });
    expect(getSpy).toHaveBeenCalledWith('/v1/notifications', {
      params: { category: 'REMINDER' },
    });
    expect(result).toStrictEqual(mockData);
  });

  it('marks a notification as read via PATCH', async () => {
    const mockUpdated = { id: 1, isRead: true };
    const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValueOnce({ data: mockUpdated });

    const result = await notificationApi.markAsRead(1);
    expect(patchSpy).toHaveBeenCalledWith('/v1/notifications/1/read', null, {
      params: { userId: 1 },
    });
    expect(result).toStrictEqual(mockUpdated);
  });

  it('updates notification settings via PUT', async () => {
    const payload = { remindEvent7Days: false };
    const mockResponse = { ...payload, accountSecurity: true };
    const putSpy = vi.spyOn(axiosClient, 'put').mockResolvedValueOnce({ data: mockResponse });

    const result = await notificationApi.updateSettings(payload);
    expect(putSpy).toHaveBeenCalledWith('/v1/notifications/settings', payload, {
      params: { userId: 1 },
    });
    expect(result).toStrictEqual(mockResponse);
  });
});
