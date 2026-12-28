"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "./ChartTooltip";
import {
  CHART_COLORS,
  formatCompactNumber,
  formatMonthLabel,
  formatMonthTick,
} from "./chart-utils";
import { formatBdt } from "@/lib/utils";
import type { MonthlyRevenuePoint } from "@/types";

interface MonthlyRevenueChartProps {
  data: MonthlyRevenuePoint[];
  seriesName?: string;
  ariaLabel?: string;
}

/** Area chart for monthly money trends (seller payout or platform GMV). */
export function MonthlyRevenueChart({
  data,
  seriesName = "Revenue",
  ariaLabel = "Monthly revenue trend",
}: MonthlyRevenueChartProps) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-[240px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
        >
          <defs>
            <linearGradient id="m8RevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={CHART_COLORS.primary}
                stopOpacity={0.28}
              />
              <stop
                offset="95%"
                stopColor={CHART_COLORS.primary}
                stopOpacity={0.02}
              />
            </linearGradient>
          </defs>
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
            tickFormatter={(value) => formatCompactNumber(Number(value))}
            tick={{ fontSize: 11, fill: "#78716c" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            cursor={{ stroke: "#d6d3d1", strokeDasharray: "4 4" }}
            content={
              <ChartTooltip
                formatLabel={(label) => formatMonthLabel(String(label))}
                formatValue={(value) => formatBdt(value)}
              />
            }
          />
          <Area
            type="monotone"
            dataKey="revenue"
            name={seriesName}
            stroke={CHART_COLORS.primary}
            strokeWidth={2.5}
            fill="url(#m8RevenueFill)"
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
