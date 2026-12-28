"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { ChartTooltip } from "./ChartTooltip";
import { CHART_COLORS, formatCount } from "./chart-utils";
import type { ListingStatusCounts } from "@/types";

interface ListingStatusChartProps {
  counts: ListingStatusCounts;
  ariaLabel?: string;
}

/** Donut chart for listing moderation/lifecycle distribution. */
export function ListingStatusChart({
  counts,
  ariaLabel = "Listing status distribution",
}: ListingStatusChartProps) {
  const rows = [
    { name: "Active", value: counts.active, color: CHART_COLORS.primary },
    { name: "Pending", value: counts.pending, color: CHART_COLORS.accent },
    { name: "Sold", value: counts.sold, color: CHART_COLORS.muted },
  ];
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <div role="img" aria-label={ariaLabel} className="h-[240px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={rows}
            dataKey="value"
            nameKey="name"
            innerRadius="52%"
            outerRadius="78%"
            paddingAngle={2}
            stroke="#ffffff"
            strokeWidth={2}
          >
            {rows.map((row) => (
              <Cell key={row.name} fill={row.color} />
            ))}
          </Pie>
          <Tooltip
            content={
              <ChartTooltip
                formatValue={(value, name) =>
                  `${formatCount(value)} ${name ? name.toLowerCase() : "listings"}`
                }
              />
            }
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            wrapperStyle={{ fontSize: 12 }}
          />
          <text
            x="50%"
            y="44%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-stone-900 text-lg font-bold"
          >
            {formatCount(total)}
          </text>
          <text
            x="50%"
            y="54%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-stone-500 text-[10px]"
          >
            Total listings
          </text>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
