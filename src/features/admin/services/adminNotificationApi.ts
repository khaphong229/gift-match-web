import type {
  AdminNotificationLogItem,
  AdminNotificationLogsResponse,
  QueryAdminNotificationLogParams,
  TestDispatchNotificationPayload,
} from '../types/notificationLog';

const REMINDER_API_URL =
  process.env.NEXT_PUBLIC_REMINDER_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:3004';

const readErrorMessage = async (res: Response, fallback: string): Promise<string> => {
  const errorData: unknown = await res.json().catch(() => null);
  if (
    typeof errorData === 'object' &&
    errorData !== null &&
    'message' in errorData &&
    typeof errorData.message === 'string' &&
    errorData.message.length > 0
  ) {
    return errorData.message;
  }
  return fallback;
};

export async function fetchAdminNotificationLogs(
  params?: QueryAdminNotificationLogParams,
): Promise<AdminNotificationLogsResponse> {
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
  if (params?.page) {
    query.set('page', String(params.page));
  }
  if (params?.limit) {
    query.set('limit', String(params.limit));
  }

  const res = await fetch(`${REMINDER_API_URL}/api/v1/admin/notification-logs?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Không thể tải nhật ký thông báo`);
  }
  const data: AdminNotificationLogsResponse = await res.json();
  return data;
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
    throw new Error(await readErrorMessage(res, `Lỗi gửi lại thông báo (#${res.status})`));
  }
  const data: { success: boolean; message: string; log: AdminNotificationLogItem } =
    await res.json();
  return data;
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
    throw new Error(await readErrorMessage(res, `Lỗi gửi thử nghiệm (#${res.status})`));
  }
  const data: { success: boolean; message: string; log: AdminNotificationLogItem } =
    await res.json();
  return data;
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
  const data: {
    success: boolean;
    message: string;
    scannedEventsCount: number;
    triggeredCount: number;
    logsCreated: number;
  } = await res.json();
  return data;
}
