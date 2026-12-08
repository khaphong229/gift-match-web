import type { Recipient } from '@/features/recipient/types';
import { normalizeSearchText } from '@/utils/normalizeSearchText';
import { getLunarDate } from './lunarCalendar';

export type SpecialDateReminder = {
  id: string;
  title: string;
  calendarLabel: string;
  day: number;
  month: number;
  year: number;
  recipientNames: string[];
  daysLeft?: number;
};

const isFemale = (gender?: string) => {
  const value = normalizeSearchText(gender ?? '');
  return ['female', 'woman', 'girl', 'nu', 'f'].includes(value);
};

const isMale = (gender?: string) => {
  const value = normalizeSearchText(gender ?? '');
  return ['male', 'man', 'boy', 'nam', 'm'].includes(value);
};

const isTeacher = (relationship: string) => {
  const value = normalizeSearchText(relationship);
  return (
    value === 'teacher' ||
    value.includes('thay') ||
    value.includes('co giao') ||
    value.includes('giao vien')
  );
};

const getLunarDateInSolarCalendar = (year: number, lunarDay: number, lunarMonth: number) => {
  for (let month = 1; month <= 12; month += 1) {
    const daysInMonth = new Date(year, month, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const lunar = getLunarDate(day, month, year);
      if (lunar.lunarDay === lunarDay && lunar.lunarMonth === lunarMonth) {
        return { day, month };
      }
    }
  }
  throw new Error(`Không tìm thấy ngày ${lunarDay}/${lunarMonth} âm lịch trong năm ${year}`);
};

/**
 * Tạo danh sách 11 dịp tặng quà phổ biến tại Việt Nam trong năm (cả Dương lịch và Âm lịch).
 *
 * @param year - Năm dương lịch cần tính ngày lễ.
 * @param recipients - Danh sách hồ sơ người nhận để ghép gợi ý theo giới tính / vai trò.
 * @returns Danh sách các dịp tặng quà đã sắp xếp theo thứ tự thời gian trong năm.
 */
export const getSpecialDates = (
  year: number,
  recipients: Recipient[] = [],
): SpecialDateReminder[] => {
  const femaleNames = recipients
    .filter((recipient) => isFemale(recipient.gender))
    .map((item) => item.name);
  const maleNames = recipients
    .filter((recipient) => isMale(recipient.gender))
    .map((item) => item.name);
  const teacherNames = recipients
    .filter((recipient) => isTeacher(recipient.relationship))
    .map((item) => item.name);
  const lunarNewYear = getLunarDateInSolarCalendar(year, 1, 1);
  const vuLan = getLunarDateInSolarCalendar(year, 15, 7);
  const midAutumn = getLunarDateInSolarCalendar(year, 15, 8);

  return [
    {
      id: `new-years-day-${year}`,
      title: 'Tết Dương lịch',
      calendarLabel: 'Tết Dương',
      day: 1,
      month: 1,
      year,
      recipientNames: [],
    },
    {
      id: `lunar-new-year-${year}`,
      title: 'Tết Nguyên Đán',
      calendarLabel: 'Tết Nguyên Đán',
      ...lunarNewYear,
      year,
      recipientNames: [],
    },
    {
      id: `valentines-day-${year}`,
      title: 'Lễ Tình nhân (Valentine)',
      calendarLabel: 'Valentine',
      day: 14,
      month: 2,
      year,
      recipientNames: [],
    },
    {
      id: `womens-day-international-${year}`,
      title: 'Ngày Quốc tế Phụ nữ',
      calendarLabel: 'Quốc tế 8/3',
      day: 8,
      month: 3,
      year,
      recipientNames: femaleNames,
    },
    {
      id: `family-day-${year}`,
      title: 'Ngày Gia đình Việt Nam',
      calendarLabel: 'Gia đình VN',
      day: 28,
      month: 6,
      year,
      recipientNames: [],
    },
    {
      id: `vu-lan-${year}`,
      title: 'Lễ Vu Lan',
      calendarLabel: 'Lễ Vu Lan',
      ...vuLan,
      year,
      recipientNames: [],
    },
    {
      id: `mid-autumn-${year}`,
      title: 'Tết Trung thu',
      calendarLabel: 'Trung thu',
      ...midAutumn,
      year,
      recipientNames: [],
    },
    {
      id: `womens-day-${year}`,
      title: 'Ngày Phụ nữ Việt Nam',
      calendarLabel: 'Phụ nữ VN',
      day: 20,
      month: 10,
      year,
      recipientNames: femaleNames,
    },
    {
      id: `mens-day-${year}`,
      title: 'Ngày Quốc tế Nam giới',
      calendarLabel: 'Nam giới',
      day: 19,
      month: 11,
      year,
      recipientNames: maleNames,
    },
    {
      id: `teachers-day-${year}`,
      title: 'Ngày Nhà giáo Việt Nam',
      calendarLabel: 'Nhà giáo VN',
      day: 20,
      month: 11,
      year,
      recipientNames: teacherNames,
    },
    {
      id: `christmas-${year}`,
      title: 'Giáng sinh',
      calendarLabel: 'Giáng sinh',
      day: 24,
      month: 12,
      year,
      recipientNames: [],
    },
  ].toSorted((a, b) => a.month - b.month || a.day - b.day);
};

/**
 * Lọc các dịp tặng quà sắp diễn ra trong khoảng `daysAhead` ngày kể từ `fromDate`.
 *
 * @param recipients - Danh sách người nhận để ghép gợi ý.
 * @param fromDate - Mốc ngày hiện tại.
 * @param daysAhead - Số ngày nhìn trước (mặc định 7 ngày).
 * @returns Danh sách các dịp sắp tới đã loại trùng theo năm.
 */
export const getUpcomingSpecialDates = (
  recipients: Recipient[],
  fromDate = new Date(),
  daysAhead = 7,
): SpecialDateReminder[] => {
  const start = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const end = start + daysAhead * 86_400_000;

  const upcoming = [fromDate.getFullYear(), fromDate.getFullYear() + 1, fromDate.getFullYear() + 2]
    .flatMap((year) => getSpecialDates(year, recipients))
    .map((specialDate) => {
      const date = Date.UTC(specialDate.year, specialDate.month - 1, specialDate.day);
      return { ...specialDate, daysLeft: Math.round((date - start) / 86_400_000) };
    })
    .filter((specialDate) => {
      const date = Date.UTC(specialDate.year, specialDate.month - 1, specialDate.day);
      return date >= start && date <= end;
    });

  const nextOccurrenceBySpecialDate = new Map<string, SpecialDateReminder>();
  for (const specialDate of upcoming) {
    const key = specialDate.id.replace(/-\d{4}$/u, '');
    const current = nextOccurrenceBySpecialDate.get(key);
    if (!current || (specialDate.daysLeft ?? 0) < (current.daysLeft ?? 0)) {
      nextOccurrenceBySpecialDate.set(key, specialDate);
    }
  }

  return [...nextOccurrenceBySpecialDate.values()].toSorted(
    (a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0),
  );
};
