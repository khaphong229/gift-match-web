/**
 * Types cho module M06: Trung tâm thông báo & Cài đặt thông báo.
 */

export type NotificationCategory = 'ALL' | 'REMINDER' | 'COIN' | 'SYSTEM';

export type NotificationIconType =
  | 'GIGI_REMINDER'
  | 'GIGI_COIN'
  | 'GIGI_HAPPY'
  | 'GIGI_THINKING'
  | 'GIGI_EMPTY';

export type NotificationItem = {
  id: number;
  userId: number;
  eventId?: number | null;
  eventTitle?: string | null;
  recipientName?: string | null;
  eventDate?: string | null;
  occurrenceDate?: string | null;
  daysBefore?: number | null;
  scheduledAt?: string | null;
  userNote?: string | null;
  title: string;
  body: string;
  category: 'REMINDER' | 'COIN' | 'SYSTEM';
  iconType: NotificationIconType;
  actionUrl?: string | null;
  actionLabel?: string | null;
  isMandatory: boolean;
  suggestedProducts?: { id: number; name: string; price: number }[];
  sendStatus?: 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED';
  channel?: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
};

export type NotificationSettings = {
  userId?: number;
  // Bắt buộc (Khóa toggle, không thể tắt)
  accountSecurity: boolean;
  criticalTransactions: boolean;

  // Tùy chọn: Nhắc hẹn sự kiện
  remindEvent7Days: boolean;
  remindEvent3Days: boolean;
  remindEvent1Day: boolean;
  remindEventSameDay: boolean;

  // Tùy chọn: Gợi ý quà & Giảm giá
  giftRecommendations: boolean;
  priceDropAlerts: boolean;
  promotionsAndVouchers: boolean;

  // Tùy chọn: Điểm danh & Gift Coin
  dailyCheckinReminder: boolean;
  dailyCheckinRemindTime?: string;
  luckySpinReminder: boolean;

  // Tùy chọn: Sự kiện đặc biệt & Ngày lễ cả nước (20/11, 20/10, 8/3, Tết...)
  remindSpecialHolidays?: boolean;
  specialHolidayRemindTime?: string;
  specialHolidayDaysBefore?: number;

  // Kênh nhận thông báo
  channelWebPush: boolean;
  channelEmail: boolean;
  channelInApp: boolean;
};

export type NotificationListResponse = {
  items: NotificationItem[];
  total: number;
  unreadCount: number;
  categoryCounts?: {
    ALL: number;
    REMINDER: number;
    COIN: number;
    SYSTEM: number;
  };
  page?: number;
  limit?: number;
};

export type NotificationState = {
  items: NotificationItem[];
  total: number;
  unreadCount: number;
  categoryCounts?: {
    ALL: number;
    REMINDER: number;
    COIN: number;
    SYSTEM: number;
  };
  selectedCategory: NotificationCategory;
  settings: NotificationSettings;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  settingsStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  errorMessage: string | null;
  isSettingsModalOpen: boolean;
};
