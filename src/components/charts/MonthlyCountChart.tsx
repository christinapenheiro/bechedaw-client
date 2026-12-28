"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "./ChartTooltip";
import {
  CHART_COLORS,
  formatCount,
  formatMonthLabel,
  formatMonthTick,
} from "./chart-utils";
import type { MonthlyCountPoint } from "@/types";

interface MonthlyCountChartProps {
  data: MonthlyCountPoint[];
  seriesName?: string;
  color?: string;
  ariaLabel?: string;
}

/** Bar chart for monthly volume metrics (orders or new listings). */
export function MonthlyCountChart({
  data,
  seriesName = "Count",
  color = CHART_COLORS.primary,
  ariaLabel = "Monthly volume trend",
}: MonthlyCountChartProps) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-[240px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid
            vertical={false}
            stroke="#e7e5e4"
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="month"
            tickFormatter={(value) => formatMonthTick(String(value))}
            tick={{ fontSize: 11, fill: "#78716c" }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            tickFormatter={(value) => formatCount(Number(value))}
            tick={{ fontSize: 11, fill: "#78716c" }}
            tickLine={false}
            axisLine={false}
            width={40}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(120, 113, 108, 0.08)" }}
            content={
              <ChartTooltip
                formatLabel={(label) => formatMonthLabel(String(label))}
                formatValue={(value) => formatCount(value)}
              />
            }
          />
          <Bar
            dataKey="count"
            name={seriesName}
            fill={color}
            radius={[6, 6, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
