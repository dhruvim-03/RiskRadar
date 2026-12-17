const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
});
const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
});
const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const chartDateFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const relativeTimeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

function validDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const formatDateTime = (value: string | Date | null | undefined): string => {
  const date = validDate(value);
  return date ? dateTimeFormatter.format(date) : '—';
};
export const formatTime = (value: string | Date | null | undefined): string => {
  const date = validDate(value);
  return date ? timeFormatter.format(date) : '—';
};
export const formatDate = (value: string | Date | null | undefined): string => {
  const date = validDate(value);
  return date ? dateFormatter.format(date) : '—';
};
export const formatChartDate = (value: string | Date | null | undefined): string => {
  const date = validDate(value);
  return date ? chartDateFormatter.format(date) : '—';
};
export const formatRelativeDate = (value: string | Date | null | undefined): string => {
  const date = validDate(value);
  if (!date) return '—';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_536_000], ['month', 2_592_000], ['week', 604_800],
    ['day', 86_400], ['hour', 3_600], ['minute', 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeTimeFormatter.format(Math.round(seconds / size), unit);
  }
  return relativeTimeFormatter.format(seconds, 'second');
};
export const localTimeZoneName = (): string =>
  new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(new Date()).find(part => part.type === 'timeZoneName')?.value || '';
