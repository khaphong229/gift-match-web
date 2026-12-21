import { axiosClient, readAccessToken, renewAccessTokenOrLogout } from '@/libs/AxiosClient';
import { resolveReminderApiUrl } from '@/libs/ReminderApiUrl';
import type {
  AdminNotificationLogItem,
  AdminNotificationLogsResponse,
  BroadcastRecipientsResponse,
  BroadcastRunsResponse,
  QueryBroadcastRecipientsParams,
  EventSendHistoryResponse,
  QueryAdminNotificationLogParams,
  CreateAdminBroadcastPayload,
  CreateAdminBroadcastResponse,
  TestDispatchNotificationPayload,
} from '../types/notificationLog';

const REMINDER_API_URL = resolveReminderApiUrl();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isBroadcastSummary = (value: unknown): value is BroadcastRunsResponse['summary'] =>
  isRecord(value) &&
  typeof value.totalUsers === 'number' &&
  typeof value.checkinEnabledUsers === 'number' &&
  typeof value.holidayEnabledUsers === 'number' &&
  typeof value.inProgressRuns === 'number' &&
  typeof value.upcomingRuns === 'number';

/**
 * Parses a JSON response body and unwraps the optional `data` envelope.
 * @param res - Successful fetch response.
 * @returns The `data` field when present, otherwise the whole body.
 */
const readJsonData = async <T>(res: Response): Promise<T> => {
  const json = await res.json();
  const data: T = json?.data ?? json;
  return data;
};

const readErrorMessage = async (res: Response, fallback: string): Promise<string> => {
  const errorData: unknown = await res.json().catch(() => ({}));
  return isRecord(errorData) && typeof errorData.message === 'string'
    ? errorData.message
    : fallback;
};

const buildNotificationQueryString = (params?: QueryAdminNotificationLogParams): string => {
  const query = new URLSearchParams();
  if (params?.scope) {
    query.set('scope', params.scope);
  }
  if (params?.channel && params.channel !== 'ALL') {
    query.set('channel', params.channel);
  }
  if (params?.sendStatus && params.sendStatus !== 'ALL') {
    query.set('sendStatus', params.sendStatus);
  }
  if (params?.search) {
    query.set('search', params.search);
  }
  if (params?.eventId) {
    query.set('eventId', String(params.eventId));
  }
  if (params?.page) {
    query.set('page', String(params.page));
  }
  if (params?.limit) {
    query.set('limit', String(params.limit));
  }
  return query.toString();
};

const resolveTotalCount = (rawTotal: unknown, items: AdminNotificationLogItem[]): number => {
  if (typeof rawTotal === 'number') {
    return rawTotal;
  }
  return items.length;
};

const withBearer = (init: RequestInit | undefined, token: string | null): RequestInit => {
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return { ...init, headers };
};

/**
 * Gọi API quản trị kèm Bearer Token; bị 401 thì làm mới token và gửi lại một lần.
 *
 * @param input - URL cần gọi.
 * @param init - Tùy chọn của `fetch`.
 * @returns Response của lần gọi cuối cùng.
 */
const fetchAdminApi = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const token = typeof window === 'undefined' ? null : readAccessToken();
  const res = await fetch(input, withBearer(init, token));
  if (res.status !== 401 || !token) {
    return res;
  }
  const newToken = await renewAccessTokenOrLogout();
  return newToken ? await fetch(input, withBearer(init, newToken)) : res;
};

export async function fetchAdminNotificationLogs(
  params?: QueryAdminNotificationLogParams,
): Promise<AdminNotificationLogsResponse> {
  const queryString = buildNotificationQueryString(params);
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/notification-logs?${queryString}`,
    { cache: 'no-store' },
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Không thể tải nhật ký thông báo`);
  }
  const json = await res.json();
  const rawData =
    json && typeof json === 'object' && 'data' in json && json.data ? json.data : json;

  const items: AdminNotificationLogItem[] = Array.isArray(rawData?.items) ? rawData.items : [];
  const total = resolveTotalCount(rawData?.total, items);
  const page = typeof rawData?.page === 'number' ? rawData.page : 1;
  const limit = typeof rawData?.limit === 'number' ? rawData.limit : 20;

  return {
    items,
    total,
    page,
    limit,
  };
}

export async function fetchEventSendHistory(eventId: number): Promise<EventSendHistoryResponse> {
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/events/${eventId}/send-history`,
    { cache: 'no-store' },
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Không thể tải lịch sử gửi`);
  }
  return await readJsonData(res);
}

export async function updateEventGiftStatus(
  eventId: number,
  giftPrepared: boolean,
): Promise<{ giftPrepared: boolean }> {
  const res = await fetchAdminApi(`${REMINDER_API_URL}/api/v1/events/${eventId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ giftPrepared }),
  });
  if (!res.ok) {
    throw new Error(
      await readErrorMessage(res, `Không thể cập nhật trạng thái quà (#${res.status})`),
    );
  }
  return await readJsonData(res);
}

export async function deleteBroadcastRun(runId: string): Promise<{ deleted: boolean }> {
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/broadcasts/${encodeURIComponent(runId)}`,
    { method: 'DELETE' },
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Không thể xóa đợt gửi (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function resendNotification(
  id: number,
  customTargetEmail?: string,
): Promise<{
  success: boolean;
  message: string;
  log: AdminNotificationLogItem;
}> {
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/notification-logs/${id}/resend`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customTargetEmail }),
    },
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi gửi lại thông báo (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function testDispatchNotification(payload: TestDispatchNotificationPayload): Promise<{
  success: boolean;
  message: string;
  log: AdminNotificationLogItem;
}> {
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/notification-logs/test-dispatch`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi gửi thử nghiệm (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function triggerCronScan(forceAll = false): Promise<{
  success: boolean;
  message: string;
  scannedEventsCount: number;
  triggeredCount: number;
  logsCreated: number;
}> {
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/notification-logs/trigger-cron`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ forceAll }),
    },
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi quét lịch (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function fetchBroadcastRuns(): Promise<BroadcastRunsResponse> {
  let responseData: unknown;
  try {
    const response = await axiosClient.get<unknown>('/admin/broadcasts', {
      headers: { 'Cache-Control': 'no-store' },
    });
    responseData = response.data;
  } catch (error: unknown) {
    const status = isRecord(error) && typeof error.status === 'number' ? error.status : undefined;
    if (status !== undefined) {
      throw new Error(`HTTP ${status}: Không thể tải danh sách gửi hàng loạt`, { cause: error });
    }
    throw error;
  }
  const rawData = isRecord(responseData) && responseData.data ? responseData.data : responseData;
  return {
    summary:
      isRecord(rawData) && isBroadcastSummary(rawData.summary)
        ? rawData.summary
        : {
            totalUsers: 0,
            checkinEnabledUsers: 0,
            holidayEnabledUsers: 0,
            inProgressRuns: 0,
            upcomingRuns: 0,
          },
    items: isRecord(rawData) && Array.isArray(rawData.items) ? rawData.items : [],
  };
}

export async function createAdminBroadcast(
  payload: CreateAdminBroadcastPayload,
): Promise<CreateAdminBroadcastResponse> {
  const res = await fetchAdminApi(`${REMINDER_API_URL}/api/v1/admin/broadcasts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi tạo thông báo hàng loạt (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function fetchBroadcastRecipients(
  runId: string,
  params: QueryBroadcastRecipientsParams,
): Promise<BroadcastRecipientsResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.status !== 'ALL') {
    query.set('status', params.status);
  }
  if (params.channel !== 'ALL') {
    query.set('channel', params.channel);
  }
  if (params.search.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.daysBefore !== null) {
    query.set('daysBefore', String(params.daysBefore));
  }
  const res = await fetchAdminApi(
    `${REMINDER_API_URL}/api/v1/admin/broadcasts/${encodeURIComponent(runId)}/recipients?${query.toString()}`,
    { cache: 'no-store' },
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Không thể tải danh sách người nhận`);
  }
  const json = await res.json();
  const rawData = json?.data ?? json;
  return {
    runId: typeof rawData?.runId === 'string' ? rawData.runId : runId,
    total: typeof rawData?.total === 'number' ? rawData.total : 0,
    page: typeof rawData?.page === 'number' ? rawData.page : params.page,
    limit: typeof rawData?.limit === 'number' ? rawData.limit : params.limit,
    items: Array.isArray(rawData?.items) ? rawData.items : [],
  };
}
