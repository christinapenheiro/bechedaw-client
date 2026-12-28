export const CHART_COLORS = {
  primary: "#0f766e",
  primarySoft: "#99f6e4",
  accent: "#f59e0b",
  muted: "#a8a29e",
  success: "#15803d",
  danger: "#b91c1c",
  info: "#0369a1",
} as const;

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Formats a `YYYY-MM` bucket as "Sep 2025" for tooltips. */
export function formatMonthLabel(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const monthName = MONTH_NAMES[Number(match[2]) - 1];
  return monthName ? `${monthName} ${match[1]}` : value;
}

/** Formats a `YYYY-MM` bucket as "Sep 25" for compact axis ticks. */
export function formatMonthTick(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const monthName = MONTH_NAMES[Number(match[2]) - 1];
  return monthName ? `${monthName} ${match[1]?.slice(2)}` : value;
}

/** Compact number formatting for chart axes (e.g. 12.5K). */
export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Full count formatting with thousands separators. */
export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("en-US").format(value);
}

export function truncateLabel(value: string, maxLength = 16): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1)}…`;
}
