/**
 * Date and time formatting utilities locked to Vietnam timezone (Asia/Ho_Chi_Minh).
 */

const VN_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function getVietnamDateString(date: Date = new Date()): string {
  return VN_DATE_FORMATTER.format(date);
}

export function getMonthPrefix(workDate: string): string {
  return workDate.slice(0, 7);
}

/**
 * Extracts start/end HH:mm strings from common Vietnamese time range formats
 * such as "08h00 - 11h30", "8h00 – 10h00", "08:00-11:30", or "14h00".
 */
export function extractTimeBounds(timeDisplay: string): {
  startTime: string | null;
  endTime: string | null;
} {
  const matches = Array.from(timeDisplay.matchAll(/(\d{1,2})\s*[h:]\s*(\d{2})/gi));
  const normalize = (m: RegExpMatchArray | undefined): string | null => {
    if (!m) return null;
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };

  return {
    startTime: normalize(matches[0]),
    endTime: normalize(matches[1]),
  };
}
