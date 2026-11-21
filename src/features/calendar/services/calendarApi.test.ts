import { AxiosHeaders } from 'axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { calendarApi } from './calendarApi';

const createResponse = <T>(data: T): AxiosResponse<T> => ({
  data,
  status: 200,
  statusText: 'OK',
  headers: new AxiosHeaders(),
  config: { headers: new AxiosHeaders() } satisfies InternalAxiosRequestConfig,
});

vi.mock(import('@/libs/AxiosClient'), async (importOriginal) => {
  const { axiosClient: client } = await importOriginal();
  return {
    axiosClient: Object.assign(client, {
      get: vi.fn<typeof client.get>(),
    }),
  };
});

describe('calendar API service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('accepts a direct event list and a standard data envelope', async () => {
    const events = [
      {
        id: 1,
        userId: 1,
        recipientId: 1,
        recipientNameSnapshot: 'Chị Lan',
        title: 'Sinh nhật',
        eventType: 'BIRTHDAY',
        calendarType: 'SOLAR',
        eventDay: 3,
        eventMonth: 10,
        repeatYearly: true,
        nextOccurrenceSolar: '2026-10-03',
        remindDaysBefore: [7, 3, 1],
        remindTime: '08:00',
        notifyChannels: ['WEB_PUSH'],
        isActive: true,
      },
    ];
    // This method is replaced with a Vitest mock by the module factory.
    // oxlint-disable-next-line typescript/unbound-method
    const mockGet = vi.mocked(axiosClient.get);
    mockGet
      .mockResolvedValueOnce(createResponse(events))
      .mockResolvedValueOnce(createResponse({ data: events }));

    await expect(calendarApi.getUpcomingEvents()).resolves.toStrictEqual(events);
    await expect(calendarApi.getEvents()).resolves.toStrictEqual(events);
  });

  it('rejects malformed event-list responses instead of storing an invalid value', async () => {
    // This method is replaced with a Vitest mock by the module factory.
    // oxlint-disable-next-line typescript/unbound-method
    const mockGet = vi.mocked(axiosClient.get);
    mockGet.mockResolvedValueOnce(createResponse({ message: 'Unexpected response' }));

    await expect(calendarApi.getUpcomingEvents()).rejects.toThrow(
      'Dữ liệu danh sách sự kiện không hợp lệ',
    );
  });
});
