// Phones set their timezone from location, so the device timezone is the right source.
export const getTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';

// 'en-CA' formats as YYYY-MM-DD, which maps directly to a Postgres `date`
export const todayISO = (tz = getTimeZone()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

// Plain dates are handled in UTC so that no timezone can shift them to another day.
const toUTC = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const addDays = (iso: string, days: number) => {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const formatDate = (
  iso: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toUTC(iso));

// Months are YYYY-MM
export const addMonths = (month: string, count: number) => {
  const d = toUTC(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + count);
  return d.toISOString().slice(0, 7);
};

export const monthRange = (month: string) => ({
  from: `${month}-01`,
  to: addDays(`${addMonths(month, 1)}-01`, -1),
});

export const daysBetween = (from: string, to: string) =>
  Math.round((toUTC(to).getTime() - toUTC(from).getTime()) / 86_400_000);

// e.g. "12 days", "3 mo", "2 yr 4 mo"
export const timeUntil = (date: string) => {
  const today = todayISO();
  const days = daysBetween(today, date);
  if (days < 31) return `${days} ${days === 1 ? 'day' : 'days'}`;
  const [y1, m1, d1] = today.split('-').map(Number);
  const [y2, m2, d2] = date.split('-').map(Number);
  const months = Math.max(1, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
  const years = Math.floor(months / 12);
  return [years && `${years} yr`, months % 12 && `${months % 12} mo`].filter(Boolean).join(' ');
};
