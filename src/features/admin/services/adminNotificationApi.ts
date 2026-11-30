import type {
  AdminNotificationLogItem,
  AdminNotificationLogsResponse,
  BroadcastRecipientsResponse,
  BroadcastRunsResponse,
  QueryBroadcastRecipientsParams,
  EventSendHistoryResponse,
  QueryAdminNotificationLogParams,
  TestDispatchNotificationPayload,
} from '../types/notificationLog';

/**
 * Returns the first candidate that is a non-empty string, mirroring `||` fallback semantics.
 * @param values - Candidate values in priority order.
 * @param fallback - Value used when no candidate is a non-empty string.
 * @returns The first non-empty candidate or the fallback.
 */
const firstNonEmpty = (values: (string | undefined)[], fallback: string): string =>
  values.find((value): value is string => typeof value === 'string' && value !== '') ?? fallback;

const REMINDER_API_URL = firstNonEmpty(
  [process.env.NEXT_PUBLIC_REMINDER_API_URL, process.env.NEXT_PUBLIC_API_URL],
  'http://localhost:3004',
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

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

export async function fetchAdminNotificationLogs(
  params?: QueryAdminNotificationLogParams,
): Promise<AdminNotificationLogsResponse> {
  const queryString = buildNotificationQueryString(params);
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs?${queryString}`, {
    cache: 'no-store',
  });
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
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/events/${eventId}/send-history`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Không thể tải lịch sử gửi`);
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
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs/${id}/resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customTargetEmail }),
  });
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
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs/test-dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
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
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs/trigger-cron`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ forceAll }),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi quét lịch (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function deleteNotificationLog(id: number): Promise<{ deleted: boolean; id: number }> {
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs/${id}`, {
    method: 'DELETE',
  });
  if (res.status === 404) {
    throw new Error(`Nhật ký #${id} không còn tồn tại`);
  }
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi xóa nhật ký (#${res.status})`));
  }
  return await readJsonData(res);
}

export async function fetchBroadcastRuns(): Promise<BroadcastRunsResponse> {
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/broadcasts`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Không thể tải danh sách gửi hàng loạt`);
  }
  const json = await res.json();
  const rawData = json?.data ?? json;
  return {
    summary: rawData?.summary ?? {
      totalUsers: 0,
      checkinEnabledUsers: 0,
      holidayEnabledUsers: 0,
      inProgressRuns: 0,
      upcomingRuns: 0,
    },
    items: Array.isArray(rawData?.items) ? rawData.items : [],
  };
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
  const res = await fetch(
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

export async function deleteBroadcastRun(
  runId: string,
): Promise<{ deleted: boolean; runId: string; deletedCount: number }> {
  const res = await fetch(
    `${REMINDER_API_URL}/api/v1/admin/broadcasts/${encodeURIComponent(runId)}`,
    { method: 'DELETE' },
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Lỗi xóa đợt gửi (#${res.status})`));
  }
  return await readJsonData(res);
}
