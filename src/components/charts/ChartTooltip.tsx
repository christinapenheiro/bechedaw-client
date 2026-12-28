import { formatCount } from "./chart-utils";

export interface ChartTooltipEntry {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<ChartTooltipEntry>;
  formatLabel?: (label: string | number) => string;
  formatValue?: (value: number, name?: string) => string;
}

/**
 * Shared tooltip used by all dashboard charts. Recharts injects `active`,
 * `label`, and `payload` at runtime; the extra formatters stay ours.
 */
export function ChartTooltip({
  active,
  label,
  payload,
  formatLabel,
  formatValue,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const fallbackFormatValue = (value: number): string => formatCount(value);
  const valueFormatter = formatValue ?? fallbackFormatValue;
  const heading =
    label !== undefined && label !== null
      ? formatLabel
        ? formatLabel(label)
        : String(label)
      : payload[0]?.name !== undefined
        ? String(payload[0].name)
        : undefined;

  return (
    <div className="min-w-[140px] max-w-[240px] rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-md">
      {heading ? (
        <p className="mb-1.5 font-semibold text-foreground">{heading}</p>
      ) : null}
      <ul className="space-y-1">
        {payload.map((entry, index) => {
          const numericValue = Number(entry.value ?? 0);
          const entryName =
            entry.name !== undefined ? String(entry.name) : undefined;
          return (
            <li
              key={`${entry.dataKey ?? entryName ?? index}`}
              className="flex items-center justify-between gap-3"
            >
              <span className="flex min-w-0 items-center gap-1.5 text-muted">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color ?? "#0f766e" }}
                />
                <span className="truncate">{entryName ?? "Value"}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-foreground">
                {valueFormatter(
                  Number.isFinite(numericValue) ? numericValue : 0,
                  entryName
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
