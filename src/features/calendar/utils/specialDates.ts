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
  const hungKingsDay = getLunarDateInSolarCalendar(year, 10, 3);
  const vesak = getLunarDateInSolarCalendar(year, 15, 4);
  const vuLan = getLunarDateInSolarCalendar(year, 15, 7);
  const midAutumn = getLunarDateInSolarCalendar(year, 15, 8);

  return [
    {
      id: `new-years-day-${year}`,
      title: 'Tết Dương lịch',
      calendarLabel: 'Tết Dương lịch',
      day: 1,
      month: 1,
      year,
      recipientNames: [],
    },
    {
      id: `valentines-day-${year}`,
      title: 'Ngày Lễ Tình nhân (Valentine)',
      calendarLabel: 'Valentine',
      day: 14,
      month: 2,
      year,
      recipientNames: [],
    },
    {
      id: `lunar-new-year-${year}`,
      title: 'Tết Nguyên đán (Mùng 1 Tết)',
      calendarLabel: 'Tết Nguyên đán',
      ...lunarNewYear,
      year,
      recipientNames: [],
    },
    {
      id: `womens-day-international-${year}`,
      title: 'Ngày Quốc tế Phụ nữ',
      calendarLabel: 'Quốc tế Phụ nữ',
      day: 8,
      month: 3,
      year,
      recipientNames: femaleNames,
    },
    {
      id: `hung-kings-day-${year}`,
      title: 'Giỗ Tổ Hùng Vương (10/3 âm lịch)',
      calendarLabel: 'Giỗ Tổ Hùng Vương',
      ...hungKingsDay,
      year,
      recipientNames: [],
    },
    {
      id: `liberation-day-${year}`,
      title: 'Ngày Giải phóng miền Nam',
      calendarLabel: 'Ngày Giải phóng',
      day: 30,
      month: 4,
      year,
      recipientNames: [],
    },
    {
      id: `labor-day-${year}`,
      title: 'Ngày Quốc tế Lao động',
      calendarLabel: 'Quốc tế Lao động',
      day: 1,
      month: 5,
      year,
      recipientNames: [],
    },
    {
      id: `vesak-${year}`,
      title: 'Lễ Phật Đản (15/4 âm lịch)',
      calendarLabel: 'Lễ Phật Đản',
      ...vesak,
      year,
      recipientNames: [],
    },
    {
      id: `childrens-day-${year}`,
      title: 'Ngày Quốc tế Thiếu nhi',
      calendarLabel: 'Quốc tế Thiếu nhi',
      day: 1,
      month: 6,
      year,
      recipientNames: [],
    },
    {
      id: `war-invalids-day-${year}`,
      title: 'Ngày Thương binh - Liệt sĩ',
      calendarLabel: 'Ngày Thương binh - Liệt sĩ',
      day: 27,
      month: 7,
      year,
      recipientNames: [],
    },
    {
      id: `family-day-${year}`,
      title: 'Ngày Gia đình Việt Nam',
      calendarLabel: 'Ngày Gia đình',
      day: 28,
      month: 6,
      year,
      recipientNames: [],
    },
    {
      id: `vu-lan-${year}`,
      title: 'Lễ Vu Lan (Rằm tháng 7 âm lịch)',
      calendarLabel: 'Lễ Vu Lan',
      ...vuLan,
      year,
      recipientNames: [],
    },
    {
      id: `national-day-${year}`,
      title: 'Quốc khánh Việt Nam',
      calendarLabel: 'Quốc khánh',
      day: 2,
      month: 9,
      year,
      recipientNames: [],
    },
    {
      id: `august-revolution-day-${year}`,
      title: 'Ngày Cách mạng Tháng Tám',
      calendarLabel: 'Cách mạng Tháng Tám',
      day: 19,
      month: 8,
      year,
      recipientNames: [],
    },
    {
      id: `mid-autumn-${year}`,
      title: 'Tết Trung thu (Rằm tháng 8 âm lịch)',
      calendarLabel: 'Tết Trung thu',
      ...midAutumn,
      year,
      recipientNames: [],
    },
    {
      id: `womens-day-${year}`,
      title: 'Ngày Phụ nữ Việt Nam',
      calendarLabel: 'Phụ nữ Việt Nam',
      day: 20,
      month: 10,
      year,
      recipientNames: femaleNames,
    },
    {
      id: `halloween-${year}`,
      title: 'Lễ hội Halloween',
      calendarLabel: 'Halloween',
      day: 31,
      month: 10,
      year,
      recipientNames: [],
    },
    {
      id: `mens-day-${year}`,
      title: 'Ngày Quốc tế Nam giới',
      calendarLabel: 'Quốc tế Nam giới',
      day: 19,
      month: 11,
      year,
      recipientNames: maleNames,
    },
    {
      id: `teachers-day-${year}`,
      title: 'Ngày Nhà giáo Việt Nam',
      calendarLabel: 'Nhà giáo Việt Nam',
      day: 20,
      month: 11,
      year,
      recipientNames: teacherNames,
    },
    {
      id: `christmas-eve-${year}`,
      title: 'Đêm Giáng sinh',
      calendarLabel: 'Đêm Giáng sinh',
      day: 24,
      month: 12,
      year,
      recipientNames: [],
    },
    {
      id: `christmas-day-${year}`,
      title: 'Lễ Giáng sinh',
      calendarLabel: 'Giáng sinh',
      day: 25,
      month: 12,
      year,
      recipientNames: [],
    },
  ].toSorted((a, b) => a.month - b.month || a.day - b.day);
};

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
