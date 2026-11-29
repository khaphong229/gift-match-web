import type {
  AdminNotificationLogItem,
  AdminNotificationLogsResponse,
  EventSendHistoryResponse,
  QueryAdminNotificationLogParams,
  TestDispatchNotificationPayload,
} from '../types/notificationLog';

const REMINDER_API_URL =
  process.env.NEXT_PUBLIC_REMINDER_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:3004';

const buildNotificationQueryString = (params?: QueryAdminNotificationLogParams): string => {
  const query = new URLSearchParams();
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
  const json = await res.json();
  return json?.data ?? json;
}

export async function resendNotification(
  id: number,
  customTargetEmail?: string,
): Promise<{ success: boolean; message: string; log: AdminNotificationLogItem }> {
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs/${id}/resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customTargetEmail }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message ?? `Lỗi gửi lại thông báo (#${res.status})`);
  }
  const json = await res.json();
  return json?.data ?? json;
}

export async function testDispatchNotification(
  payload: TestDispatchNotificationPayload,
): Promise<{ success: boolean; message: string; log: AdminNotificationLogItem }> {
  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs/test-dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message ?? `Lỗi gửi thử nghiệm (#${res.status})`);
  }
  const json = await res.json();
  return json?.data ?? json;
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
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message ?? `Lỗi quét lịch (#${res.status})`);
  }
  const json = await res.json();
  return json?.data ?? json;
}
