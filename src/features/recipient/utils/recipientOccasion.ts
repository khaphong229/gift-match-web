/**
 * Tìm dịp tặng quà gần nhất của từng người nhận để hiển thị trên thẻ người nhận.
 */

import type { ReminderEvent } from '@/features/calendar/types';
import { getDaysUntilEvent } from '@/features/calendar/utils/eventDates';
import { builtInEventTypes } from '@/features/calendar/utils/eventTypes';
import { parseBirthdayString } from '@/features/calendar/utils/recipientBirthdayEvents';
import type { Recipient } from '../types';

export type RecipientOccasion = {
  /** Mô tả dịp, vd `Sinh nhật 15/11 Âm lịch` */
  label: string;
  /** Ngày dạng `dd/MM`, vd `13/12` */
  date: string;
  /** Số ngày còn lại, 0 là hôm nay */
  daysLeft: number;
};

/** Dịp còn từ chừng này ngày trở xuống thì tô đỏ nhắc khẩn */
const URGENT_DAYS = 7;

const pad = (value: number) => String(value).padStart(2, '0');

const formatDate = (day: number, month: number) => `${pad(day)}/${pad(month)}`;

const formatOccasionLabel = (options: {
  title: string;
  day: number;
  month: number;
  isLunar: boolean;
}) =>
  `${options.title} ${formatDate(options.day, options.month)}${options.isLunar ? ' Âm lịch' : ''}`;

const toEventOccasion = (event: ReminderEvent, today?: Date): RecipientOccasion | null => {
  const daysLeft = getDaysUntilEvent({
    eventDate: { day: event.eventDay, month: event.eventMonth, year: event.eventYear ?? undefined },
    calendarType: event.calendarType,
    repeatYearly: event.repeatYearly,
    today,
  });
  if (daysLeft === null) {
    return null;
  }
  const title = builtInEventTypes.find((type) => type.id === event.eventType)?.label ?? event.title;
  return {
    label: formatOccasionLabel({
      title,
      day: event.eventDay,
      month: event.eventMonth,
      isLunar: event.calendarType === 'LUNAR',
    }),
    date: formatDate(event.eventDay, event.eventMonth),
    daysLeft,
  };
};

const toBirthdayOccasion = (recipient: Recipient, today?: Date): RecipientOccasion | null => {
  const birthday = parseBirthdayString(recipient.birthday);
  if (!birthday) {
    return null;
  }
  const daysLeft = getDaysUntilEvent({
    eventDate: { day: birthday.day, month: birthday.month },
    calendarType: 'SOLAR',
    repeatYearly: true,
    today,
  });
  if (daysLeft === null) {
    return null;
  }
  return {
    label: formatOccasionLabel({
      title: 'Sinh nhật',
      day: birthday.day,
      month: birthday.month,
      isLunar: false,
    }),
    date: formatDate(birthday.day, birthday.month),
    daysLeft,
  };
};

/**
 * Lấy dịp sắp tới gần nhất của người nhận: ưu tiên sự kiện trong lịch nhắc,
 * không có thì dùng ngày sinh trong hồ sơ.
 *
 * @param options - Người nhận, danh sách sự kiện của người dùng và ngày tham chiếu.
 * @param options.recipient - Người nhận cần tìm dịp.
 * @param options.events - Sự kiện lịch nhắc của người dùng.
 * @param options.today - Ngày tham chiếu, mặc định là hôm nay.
 * @returns Dịp gần nhất, hoặc `null` khi chưa có dịp nào.
 */
export const getNextRecipientOccasion = (options: {
  recipient: Recipient;
  events: ReminderEvent[];
  today?: Date;
}) => {
  const eventOccasions = options.events
    .filter((event) => event.isActive && String(event.recipientId) === options.recipient.id)
    .map((event) => toEventOccasion(event, options.today))
    .filter((occasion): occasion is RecipientOccasion => occasion !== null);

  const occasions =
    eventOccasions.length > 0
      ? eventOccasions
      : [toBirthdayOccasion(options.recipient, options.today)].filter(
          (occasion): occasion is RecipientOccasion => occasion !== null,
        );

  let nearest: RecipientOccasion | null = null;
  for (const occasion of occasions) {
    if (!nearest || occasion.daysLeft < nearest.daysLeft) {
      nearest = occasion;
    }
  }
  return nearest;
};

/**
 * Kiểm tra dịp đã đủ gần để cần nhắc khẩn.
 *
 * @param occasion - Dịp cần kiểm tra.
 * @returns `true` khi còn từ 7 ngày trở xuống.
 */
export const isOccasionUrgent = (occasion: RecipientOccasion) => occasion.daysLeft <= URGENT_DAYS;

/**
 * Ghép mô tả dịp với số ngày còn lại.
 *
 * @param occasion - Dịp cần hiển thị.
 * @returns Chuỗi dạng `Sinh nhật 07/12 · còn 3 ngày`.
 */
export const formatOccasion = (occasion: RecipientOccasion) =>
  `${occasion.label} · ${occasion.daysLeft === 0 ? 'hôm nay' : `còn ${occasion.daysLeft} ngày`}`;
