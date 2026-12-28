const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateInput(value: string): Date | null {
  const match = DATE_INPUT_PATTERN.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Converts an `<input type="date">` value into the start of that local day
 * as an ISO timestamp accepted by the API's date-range filters.
 */
export function dateInputToStartIso(value: string): string | undefined {
  const date = parseDateInput(value);
  if (!date) return undefined;
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

/**
 * Converts an `<input type="date">` value into the inclusive end of that
 * local day as an ISO timestamp accepted by the API's date-range filters.
 */
export function dateInputToEndIso(value: string): string | undefined {
  const date = parseDateInput(value);
  if (!date) return undefined;
  date.setHours(23, 59, 59, 999);
  return date.toISOString();
}

export function isValidDateRange(from: string, to: string): boolean {
  if (!from || !to) return true;
  const fromDate = parseDateInput(from);
  const toDate = parseDateInput(to);
  if (!fromDate || !toDate) return false;
  return fromDate.getTime() <= toDate.getTime();
}
