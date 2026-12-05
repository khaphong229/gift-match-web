import { AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { notificationApi } from './notificationApi';

const createResponse = <T>(data: T): AxiosResponse<T> => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: new AxiosHeaders(),
  config: { headers: new AxiosHeaders() } satisfies InternalAxiosRequestConfig,
});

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
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce(createResponse(mockData));

    const result = await notificationApi.getNotifications({ category: 'REMINDER' });
    expect(getSpy).toHaveBeenCalledWith('/v1/notifications', {
      params: { category: 'REMINDER' },
    });
    expect(result).toStrictEqual(mockData);
  });

  it('marks a notification as read via PATCH', async () => {
    const mockUpdated = { id: 1, isRead: true };
    const patchSpy = vi
      .spyOn(axiosClient, 'patch')
      .mockResolvedValueOnce(createResponse(mockUpdated));

    const result = await notificationApi.markAsRead(1);
    expect(patchSpy).toHaveBeenCalledWith(
      '/v1/notifications/1/read',
      {},
      {
        params: { userId: 5 },
      },
    );
    expect(result).toStrictEqual(mockUpdated);
  });

  it('marks all notifications as read via PATCH', async () => {
    const mockResponse = { success: true, updatedCount: 2, unreadCount: 0 };
    const patchSpy = vi
      .spyOn(axiosClient, 'patch')
      .mockResolvedValueOnce(createResponse(mockResponse));

    const result = await notificationApi.markAllAsRead(5);
    expect(patchSpy).toHaveBeenCalledWith(
      '/v1/notifications/read-all',
      {},
      {
        params: { userId: 5 },
      },
    );
    expect(result).toStrictEqual(mockResponse);
  });

  it('updates notification settings via PUT', async () => {
    const payload = { remindEvent7Days: false };
    const mockResponse = { ...payload, accountSecurity: true };
    const putSpy = vi.spyOn(axiosClient, 'put').mockResolvedValueOnce(createResponse(mockResponse));

    const result = await notificationApi.updateSettings(payload);
    expect(putSpy).toHaveBeenCalledWith('/v1/notifications/settings', payload, {
      params: { userId: 5 },
    });
    expect(result).toStrictEqual(mockResponse);
  });
});
