export interface DayOption {
  dateStr: string; // YYYY-MM-DD
  dayShort: string; // Mon
  dayNum: string; // 14
  monthShort: string; // Dec
  isToday: boolean;
  label: string; // Today, Tomorrow, or Fri, Dec 12
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUpcomingDays(count = 14): DayOption[] {
  const today = new Date();
  const result: DayOption[] = [];

  for (let i = 0; i < count; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const dateStr = toDateStr(d);
    const dayShort = WEEKDAYS[d.getDay()];
    const dayNum = String(d.getDate());
    const monthShort = MONTHS[d.getMonth()];
    const isToday = i === 0;
    const label =
      i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${dayShort}, ${monthShort} ${dayNum}`;

    result.push({ dateStr, dayShort, dayNum, monthShort, isToday, label });
  }
  return result;
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr ?? '00'} ${suffix}`;
}

export function formatDatePretty(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d);
  const today = toDateStr(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = toDateStr(tomorrowDate);

  const formatted = `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${d}`;
  if (dateStr === today) return `Today · ${formatted}`;
  if (dateStr === tomorrow) return `Tomorrow · ${formatted}`;
  return formatted;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function isBookingUpcoming(dateStr: string, timeSlot: string): boolean {
  const now = new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeSlot.split(':').map(Number);
  if ([y, m, d, hh, mm].some(Number.isNaN)) return true;
  const appt = new Date(y, m - 1, d, hh, mm);
  return appt.getTime() >= now.getTime();
}

export function isSlotInPast(dateStr: string, timeSlot: string): boolean {
  return !isBookingUpcoming(dateStr, timeSlot);
}

export function generateReferenceCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'LK-';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
