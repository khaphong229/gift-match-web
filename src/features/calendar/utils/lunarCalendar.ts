/**
 * Thuật toán tính Âm lịch Việt Nam chuẩn (Hồ Ngọc Đức) dùng trực tiếp trên Frontend.
 * Giúp hiển thị ngày Âm lịch nhỏ ngay dưới ngày Dương lịch trên từng ô lịch.
 */

export type LunarDateResult = {
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  isLeap: boolean;
  displayText: string;
};

export type SolarDateResult = {
  day: number;
  month: number;
  year: number;
};

const TIMEZONE = 7;

function jdn(day: number, month: number, year: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  let jd =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32_045;
  if (jd < 2_299_161) {
    jd = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32_083;
  }
  return jd;
}

function getNewMoonDay(k: number, timeZone: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = Math.PI / 180;
  let Jd1 = 2_415_020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 -= 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(2 * dr * Mpr);
  C1 -= 0.0004 * Math.sin(3 * dr * Mpr);
  C1 += 0.0104 * Math.sin(2 * dr * F) - 0.0051 * Math.sin((M + Mpr) * dr);
  C1 -= 0.0074 * Math.sin((M - Mpr) * dr) + 0.0004 * Math.sin((2 * F + M) * dr);
  C1 -= 0.0004 * Math.sin((2 * F - M) * dr) - 0.0006 * Math.sin((2 * F + Mpr) * dr);
  C1 += 0.001 * Math.sin((2 * F - Mpr) * dr) + 0.0005 * Math.sin((2 * Mpr + M) * dr);
  const deltat =
    T < -4 ? 102 + 102 * T + 25.3 * T2 : -0.000075 + 0.0000297 * T + 0.000024 * T2 - 0.0000002 * T3;
  const Jd = Jd1 + C1 - deltat;
  return Math.floor(Jd + 0.5 + timeZone / 24);
}

function getSunLongitude(jdnDay: number, timeZone: number): number {
  const T = (jdnDay - 0.5 - timeZone / 24 - 2_451_545) / 36_525;
  const T2 = T * T;
  const dr = Math.PI / 180;
  const L0 = 280.46645 + 36_000.76983 * T + 0.0003032 * T2;
  const M = 357.5291 + 35_999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const C =
    (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) +
    (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) +
    0.00029 * Math.sin(dr * 3 * M);
  let theta = L0 + C;
  theta *= dr;
  theta -= Math.PI * 2 * Math.floor(theta / (Math.PI * 2));
  return Math.floor((theta / Math.PI) * 6);
}

function getLunarMonth11(year: number, timeZone: number): number {
  const off = jdn(31, 12, year) - 2_415_021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

/**
 * Lấy thông tin Âm lịch từ ngày Dương lịch (ngày, tháng, năm)
 * @param solarDay Ngày Dương lịch
 * @param solarMonth Tháng Dương lịch
 * @param solarYear Năm Dương lịch
 * @returns Kết quả ngày Âm lịch
 */
export function getLunarDate(
  solarDay: number,
  solarMonth: number,
  solarYear: number,
): LunarDateResult {
  const dayNumber = jdn(solarDay, solarMonth, solarYear);
  const k = Math.floor((dayNumber - 2_415_021.0769986) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, TIMEZONE);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, TIMEZONE);
  }
  let a11 = getLunarMonth11(solarYear, TIMEZONE);
  let b11 = a11;
  let lunarYear = solarYear;
  if (a11 >= monthStart) {
    lunarYear = solarYear - 1;
    a11 = getLunarMonth11(solarYear - 1, TIMEZONE);
  } else {
    b11 = getLunarMonth11(solarYear + 1, TIMEZONE);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    let leapMonthDiff = 0;
    let last = 0;
    for (let i = 1; i <= diff; i += 1) {
      const arc = getSunLongitude(getNewMoonDay(k - diff + i, TIMEZONE), TIMEZONE);
      if (arc === last) {
        leapMonthDiff = i;
        break;
      }
      last = arc;
    }
    if (leapMonthDiff > 0 && diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = true;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth -= 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  // Nếu là ngày mùng 1 đầu tháng thì hiển thị "1/M" (vd 1/9, 1/10)
  // Nếu là ngày bình thường thì hiển thị số ngày âm (vd 15, 29)
  const displayText = lunarDay === 1 ? `${lunarDay}/${lunarMonth}` : `${lunarDay}`;

  return {
    lunarDay,
    lunarMonth,
    lunarYear,
    isLeap: lunarLeap,
    displayText,
  };
}

/**
 * Chuyển số ngày Julius ngược về ngày Dương lịch
 * @param jd Số ngày Julius
 * @returns Ngày Dương lịch tương ứng
 */
function jdToDate(jd: number): SolarDateResult {
  const a = jd + 32_044;
  const b = Math.floor((4 * a + 3) / 146_097);
  const c = a - Math.floor((146_097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { day, month, year };
}

/**
 * Quy đổi ngày Âm lịch sang ngày Dương lịch tương ứng
 * @param lunarDay Ngày Âm lịch (1 - 30)
 * @param lunarMonth Tháng Âm lịch (1 - 12)
 * @param lunarYear Năm Âm lịch
 * @param isLeap Có phải tháng nhuận hay không (mặc định false)
 * @returns Ngày Dương lịch tương ứng
 */
export function convertLunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeap = false,
): SolarDateResult {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, TIMEZONE);
    b11 = getLunarMonth11(lunarYear, TIMEZONE);
  } else {
    a11 = getLunarMonth11(lunarYear, TIMEZONE);
    b11 = getLunarMonth11(lunarYear + 1, TIMEZONE);
  }
  const k = Math.floor(0.5 + (a11 - 2_415_021.0769986) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) {
    off += 12;
  }
  if (b11 - a11 > 365) {
    let leapMonth = 0;
    let last = 0;
    for (let i = 1; i <= 13; i += 1) {
      const arc = getSunLongitude(getNewMoonDay(k + i, TIMEZONE), TIMEZONE);
      if (arc === last) {
        leapMonth = i - 1;
        break;
      }
      last = arc;
    }
    let leapMonthIndex = leapMonth - 2;
    if (leapMonthIndex < 0) {
      leapMonthIndex += 12;
    }
    if (isLeap && lunarMonth === leapMonthIndex) {
      off = leapMonth;
    } else if (off >= leapMonth) {
      off += 1;
    }
  }
  const monthStart = getNewMoonDay(k + off, TIMEZONE);
  return jdToDate(monthStart + lunarDay - 1);
}
