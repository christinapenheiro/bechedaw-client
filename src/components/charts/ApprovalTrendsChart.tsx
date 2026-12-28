"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
import type { ApprovalTrendPoint } from "@/types";

interface ApprovalTrendsChartProps {
  data: ApprovalTrendPoint[];
}

/** Grouped bar chart of seller application decisions per month. */
export function ApprovalTrendsChart({ data }: ApprovalTrendsChartProps) {
  return (
    <div
      role="img"
      aria-label="Seller application approvals and rejections by month"
      className="h-[240px] w-full min-w-0"
    >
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
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 12, paddingTop: 6 }}
          />
          <Bar
            dataKey="approved"
            name="Approved"
            fill={CHART_COLORS.success}
            radius={[6, 6, 0, 0]}
            maxBarSize={28}
          />
          <Bar
            dataKey="rejected"
            name="Rejected"
            fill={CHART_COLORS.danger}
            radius={[6, 6, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
