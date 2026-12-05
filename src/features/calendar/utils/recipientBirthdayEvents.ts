import type { Recipient } from '@/features/recipient/types';
import type { ReminderEvent } from '../types';

export type ProfileBirthdayEvent = ReminderEvent & {
  isFromProfile: boolean;
};

/**
 * Phân tích chuỗi ngày sinh (ISO hoặc DD/MM/YYYY) thành day, month, year.
 * @param rawBirthday Chuỗi ngày sinh thô từ hồ sơ
 * @returns Ngày, tháng, năm sinh hoặc null nếu không hợp lệ
 */
export const parseBirthdayString = (
  rawBirthday?: string | null,
): { day: number; month: number; birthYear?: number } | null => {
  if (!rawBirthday || typeof rawBirthday !== 'string') {
    return null;
  }

  const trimmed = rawBirthday.trim();
  if (!trimmed) {
    return null;
  }

  // Format 1: YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss...
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/u.exec(trimmed);
  if (isoMatch && isoMatch[1] && isoMatch[2] && isoMatch[3]) {
    const year = Math.trunc(Number(isoMatch[1]));
    const month = Math.trunc(Number(isoMatch[2]));
    const day = Math.trunc(Number(isoMatch[3]));
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { day, month, birthYear: year };
    }
  }

  // Format 2: DD/MM/YYYY
  const vnMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/u.exec(trimmed);
  if (vnMatch && vnMatch[1] && vnMatch[2] && vnMatch[3]) {
    const day = Math.trunc(Number(vnMatch[1]));
    const month = Math.trunc(Number(vnMatch[2]));
    const year = Math.trunc(Number(vnMatch[3]));
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { day, month, birthYear: year };
    }
  }

  return null;
};

/**
 * Trả về chuỗi không rỗng đầu tiên, hoặc giá trị mặc định nếu tất cả đều rỗng.
 * @param values Các chuỗi ứng viên theo thứ tự ưu tiên
 * @param fallback Giá trị mặc định
 * @returns Chuỗi không rỗng đầu tiên hoặc fallback
 */
const firstNonEmpty = (values: (string | null | undefined)[], fallback: string): string =>
  values.find(Boolean) ?? fallback;

/**
 * Tự động chuyển đổi ngày sinh từ hồ sơ người nhận thành danh sách sự kiện sinh nhật định kỳ.
 *
 * Tự động loại trừ nếu người dùng đã tạo sự kiện sinh nhật thủ công cho người nhận đó.
 * @param recipients Danh sách người nhận
 * @param currentYear Năm dùng để tính ngày diễn ra tiếp theo
 * @param existingEvents Các sự kiện đã tạo thủ công, dùng để loại trùng
 * @returns Danh sách sự kiện sinh nhật ảo từ hồ sơ
 */
export const getRecipientBirthdayEvents = (
  recipients: Recipient[] = [],
  currentYear = new Date().getFullYear(),
  existingEvents: ReminderEvent[] = [],
): ProfileBirthdayEvent[] => {
  const existingKeys = new Set(
    existingEvents.map((e) => `${e.recipientId}-${e.eventType}-${e.eventDay}-${e.eventMonth}`),
  );

  const birthdayEvents: ProfileBirthdayEvent[] = [];

  for (let index = 0; index < recipients.length; index += 1) {
    const recipient = recipients[index];
    if (!recipient || !recipient.birthday) {
      continue;
    }

    const parsed = parseBirthdayString(recipient.birthday);
    if (!parsed) {
      continue;
    }

    const recipientNumericId = Math.trunc(Number(recipient.id)) || index + 1;
    const dedupeKey = `${recipientNumericId}-BIRTHDAY-${parsed.day}-${parsed.month}`;

    // Bỏ qua nếu đã có sự kiện sinh nhật được tạo thủ công trùng người nhận và ngày
    if (existingKeys.has(dedupeKey)) {
      continue;
    }

    const formattedMonth = String(parsed.month).padStart(2, '0');
    const formattedDay = String(parsed.day).padStart(2, '0');
    const nextOccurrenceSolar = `${currentYear}-${formattedMonth}-${formattedDay}`;

    birthdayEvents.push({
      id: -1000 - recipientNumericId,
      userId: 1,
      recipientId: recipientNumericId,
      recipientNameSnapshot: recipient.name,
      recipientRelationship: firstNonEmpty(
        [recipient.customRelationship, recipient.relationship],
        'Người nhận',
      ),
      title: `Sinh nhật ${recipient.name}`,
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR',
      eventDay: parsed.day,
      eventMonth: parsed.month,
      eventYear: parsed.birthYear,
      isLeapLunarMonth: false,
      repeatYearly: true,
      nextOccurrenceSolar,
      remindDaysBefore: [7, 3, 1],
      remindTime: '08:00:00',
      notifyChannels: ['WEB_PUSH', 'EMAIL'],
      isActive: true,
      notes: firstNonEmpty([recipient.notes], 'Tự động tạo từ ngày sinh trong hồ sơ người nhận'),
      createdAt: recipient.createdAt || new Date().toISOString(),
      updatedAt: recipient.updatedAt || new Date().toISOString(),
      isFromProfile: true,
    });
  }

  return birthdayEvents;
};
