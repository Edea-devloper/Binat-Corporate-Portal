const MILLISECONDS_PER_DAY = 864e5;

/** Pads a day or month number to two digits. */
function padToTwoDigits(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** Formats an ISO date as "dd.MM.yyyy", the format used across the portal. Returns "" when invalid. */
export function formatDateAsDayMonthYear(isoDate: string): string {
  const parsedDate = new Date(isoDate);
  if (!isoDate || isNaN(parsedDate.getTime())) return '';
  return `${padToTwoDigits(parsedDate.getDate())}.${padToTwoDigits(parsedDate.getMonth() + 1)}.${parsedDate.getFullYear()}`;
}

/** Number of whole or partial days between the given ISO date and now. */
export function getDaysSinceDate(isoDate: string, referenceDate: Date = new Date()): number {
  const parsedDate = new Date(isoDate);
  if (!isoDate || isNaN(parsedDate.getTime())) return Number.POSITIVE_INFINITY;
  return (referenceDate.getTime() - parsedDate.getTime()) / MILLISECONDS_PER_DAY;
}
