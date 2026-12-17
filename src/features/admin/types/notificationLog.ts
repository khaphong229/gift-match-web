export type NotificationChannel = 'ALL' | 'WEB_PUSH' | 'EMAIL' | 'IN_APP';

export type BroadcastCampaign = 'DAILY_CHECKIN' | 'NATIONAL_HOLIDAY' | 'ADMIN_CUSTOM';

export type NotificationSendStatus =
  | 'ALL'
  | 'PENDING'
  | 'SENT'
  | 'SENT_WITH_FALLBACK'
  | 'FAILED'
  | 'MISSED';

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
  sendStatus: 'PENDING' | 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED' | 'MISSED';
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
  giftPrepared?: boolean | null;
  occurrenceDate?: string | null;
  daysBefore?: number | null;
  sentAt?: string | null;
  campaign?: BroadcastCampaign | null;
  holidayKey?: string | null;
  createdAt: string;
};

export type EventSendHistoryItem = {
  id: number;
  channel: string;
  sendStatus: 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED';
  daysBefore: number | null;
  occurrenceDate: string | null;
  scheduledAt: string | null;
  sentAt: string;
  retryCount: number;
  lastError: string | null;
  targetEmail: string | null;
};

export type EventSendHistoryResponse = {
  eventId: number;
  eventTitle: string | null;
  totalSent: number;
  items: EventSendHistoryItem[];
};

export type AdminNotificationLogsResponse = {
  items: AdminNotificationLogItem[];
  total: number;
  page: number;
  limit: number;
};

type NotificationLogScope = 'EVENT' | 'BROADCAST' | 'ALL';

export type QueryAdminNotificationLogParams = {
  scope?: NotificationLogScope;
  channel?: string;
  sendStatus?: string;
  search?: string;
  eventId?: number;
  page?: number;
  limit?: number;
};

export type TestDispatchNotificationPayload = {
  targetEmail: string;
  channel: 'EMAIL' | 'WEB_PUSH' | 'IN_APP';
  title: string;
  body: string;
  actionUrl?: string;
  scenario?:
    | 'NORMAL'
    | 'EMAIL_FAILURE'
    | 'WEB_PUSH_FAILURE'
    | 'CATALOG_FALLBACK'
    | 'NO_GIFT'
    | 'MISSED';
};

export type BroadcastDeliveryChannel = 'IN_APP' | 'EMAIL' | 'WEB_PUSH';

export type BroadcastRunStatus = 'IN_PROGRESS' | 'UPCOMING' | 'COMPLETED';

type BroadcastChannelStats = {
  sent: number;
  fallback: number;
  failed: number;
};

type BroadcastRunDay = {
  date: string;
  daysBefore: number;
  reachedUsers: number;
  isPast: boolean;
  isToday: boolean;
};

export type BroadcastRunItem = {
  id: string;
  campaign: BroadcastCampaign;
  title: string;
  holidayKey: string | null;
  giftIdeas: string | null;
  recipientHint: string;
  occurrenceDate: string;
  status: BroadcastRunStatus;
  scheduleText: string;
  nextSendAt: string | null;
  nextSendAtText: string | null;
  lastScheduledAtText: string;
  targetUsers: number;
  customScheduleUsers: number;
  reachedUsers: number;
  failedUsers: number;
  totalDeliveries: number;
  channels: Record<BroadcastDeliveryChannel, BroadcastChannelStats>;
  lastSentAt: string | null;
  days: BroadcastRunDay[];
};

export type BroadcastSummary = {
  totalUsers: number;
  checkinEnabledUsers: number;
  holidayEnabledUsers: number;
  inProgressRuns: number;
  upcomingRuns: number;
};

export type BroadcastRunsResponse = {
  summary: BroadcastSummary;
  items: BroadcastRunItem[];
};

export type BroadcastRecipientChannelCell = {
  logId: number | null;
  status: 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED' | 'PENDING' | 'NOT_SENT' | 'DISABLED';
  lastError: string | null;
  sentAt: string | null;
};

export type BroadcastRecipientItem = {
  key: string;
  userId: number;
  targetEmail: string | null;
  daysBefore: number;
  remindTime: string | null;
  scheduledAt: string;
  sentAt: string | null;
  channels: Partial<Record<BroadcastDeliveryChannel, BroadcastRecipientChannelCell>>;
  reminderState?: BroadcastReminderState;
};

/** Trạng thái nhắc tổng hợp của 1 người nhận (gộp 3 kênh) */
export type BroadcastReminderState =
  | 'REMINDED'
  | 'PENDING'
  | 'NOT_SENT'
  | 'FAILED'
  | 'SKIPPED_CHECKED_IN'
  | 'DISABLED';

export type BroadcastRecipientsResponse = {
  runId: string;
  total: number;
  page: number;
  limit: number;
  items: BroadcastRecipientItem[];
};

export type BroadcastRecipientStatusFilter =
  | 'ALL'
  | 'SENT'
  | 'SENT_WITH_FALLBACK'
  | 'FAILED'
  | 'NOT_SENT';

export type CreateAdminBroadcastPayload = {
  title: string;
  body: string;
  /** YYYY-MM-DD (giờ VN) */
  date: string;
  /** HH:mm (giờ VN) */
  remindTime: string;
};

export type CreateAdminBroadcastResponse = {
  success: boolean;
  message: string;
  runId: string;
  scheduledAt?: string;
  targetUsers: number;
  totalDeliveries: number;
  failedDeliveries: number;
};

export type QueryBroadcastRecipientsParams = {
  page: number;
  limit: number;
  status: BroadcastRecipientStatusFilter;
  channel: 'ALL' | BroadcastDeliveryChannel;
  search: string;
  daysBefore: number | null;
};
