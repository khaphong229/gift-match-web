export type NotificationChannel = 'ALL' | 'WEB_PUSH' | 'EMAIL' | 'IN_APP';

export type NotificationSendStatus = 'ALL' | 'PENDING' | 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED';

export type AdminNotificationLogItem = {
  id: number;
  userId: number;
  eventId?: number | null;
  targetEmail?: string | null;
  title: string;
  body: string;
  category: 'REMINDER' | 'COIN' | 'SYSTEM';
  iconType: string;
  actionUrl?: string | null;
  actionLabel?: string | null;
  isMandatory: boolean;
  suggestedProducts?: { id: number; name: string; price: number }[];
  sendStatus: 'PENDING' | 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED';
  channel: string;
  retryCount?: number;
  lastError?: string | null;
  fallbackReason?: string | null;
  isRead: boolean;
  readAt?: string | null;
  scheduledAt?: string | null;
  eventDate?: string | null;
  remindMilestones?: string | null;
  remindersRemaining?: number | null;
  totalReminders?: number | null;
  nextReminderAt?: string | null;
  createdAt: string;
};

export type AdminNotificationLogsResponse = {
  items: AdminNotificationLogItem[];
  total: number;
  page: number;
  limit: number;
};

export type QueryAdminNotificationLogParams = {
  channel?: string;
  sendStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export type TestDispatchNotificationPayload = {
  targetEmail: string;
  channel: 'EMAIL' | 'WEB_PUSH' | 'IN_APP';
  title: string;
  body: string;
  actionUrl?: string;
};
