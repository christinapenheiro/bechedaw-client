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
  truncateLabel,
} from "./chart-utils";
import type { PopularCategoryPoint } from "@/types";

interface PopularCategoriesChartProps {
  data: PopularCategoryPoint[];
}

/** Horizontal bar chart of categories with the most listings. */
export function PopularCategoriesChart({
  data,
}: PopularCategoriesChartProps) {
  return (
    <div
      role="img"
      aria-label="Most popular categories by listing count"
      className="h-[240px] w-full min-w-0"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
        >
          <CartesianGrid
            horizontal={false}
            stroke="#e7e5e4"
            strokeDasharray="3 3"
          />
          <XAxis
            type="number"
            tickFormatter={(value) => formatCount(Number(value))}
            tick={{ fontSize: 11, fill: "#78716c" }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={96}
            tickFormatter={(value) => truncateLabel(String(value), 15)}
            tick={{ fontSize: 11, fill: "#57534e" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(120, 113, 108, 0.08)" }}
            content={
              <ChartTooltip
                formatLabel={(label) => String(label)}
                formatValue={(value) => `${formatCount(value)} listings`}
              />
            }
          />
          <Bar
            dataKey="count"
            name="Listings"
            fill={CHART_COLORS.primary}
            radius={[0, 6, 6, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
