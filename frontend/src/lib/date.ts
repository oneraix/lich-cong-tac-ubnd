import { formatLunarDateVN } from './lunar';

const VN_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const VN_TIME_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const VN_WEEKDAY_FMT = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  weekday: 'long',
});

export function getVietnamDateStr(date: Date = new Date()): string {
  return VN_DATE_FMT.format(date);
}

export function getVietnamClockParts(date: Date): {
  dateStr: string;
  timeStr: string;
  hhmm: string;
  fullVietnameseDate: string;
  lunarDate: string;
} {
  const dateStr = VN_DATE_FMT.format(date);
  const timeStr = VN_TIME_FMT.format(date);
  const [yy, mm, dd] = dateStr.split('-').map(Number);
  const weekdayRaw = VN_WEEKDAY_FMT.format(date);
  const weekday = weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1);

  return {
    dateStr,
    timeStr,
    hhmm: timeStr.slice(0, 5),
    fullVietnameseDate: `${weekday}, ngày ${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`,
    lunarDate: formatLunarDateVN(dd, mm, yy),
  };
}

export function formatShortVNDate(workDate: string): string {
  const [yy, mm, dd] = workDate.split('-').map(Number);
  const d = new Date(Date.UTC(yy, mm - 1, dd, 12, 0, 0));
  const weekdayRaw = VN_WEEKDAY_FMT.format(d);
  const weekday = weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1);
  return `${weekday}, ${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`;
}

export function addDays(dateStr: string, deltaDays: number): string {
  const [yy, mm, dd] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(yy, mm - 1, dd + deltaDays, 12, 0, 0));
  return d.toISOString().slice(0, 10);
}

export function formatTimeDisplayRange(startTime: string, endTime?: string): string {
  const fmt = (t: string) => t.replace(':', 'h');
  if (startTime && endTime) {
    return `${fmt(startTime)} – ${fmt(endTime)}`;
  }
  return startTime ? fmt(startTime) : '';
}

export function isNowInRange(
  currentHHmm: string,
  startTime: string | null,
  endTime: string | null,
): boolean {
  if (!startTime) return false;
  if (!endTime) return currentHHmm >= startTime && currentHHmm <= addHoursToHHmm(startTime, 2);
  return currentHHmm >= startTime && currentHHmm <= endTime;
}

function addHoursToHHmm(hhmm: string, hours: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const nextH = Math.min(23, h + hours);
  return `${String(nextH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
