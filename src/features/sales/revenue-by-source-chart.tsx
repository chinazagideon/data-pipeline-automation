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
import { formatAmount } from "@/lib/format";
import type { BreakdownDatum } from "@/types/dashboard";

interface RevenueBySourceChartProps {
  data: BreakdownDatum[];
}

export function RevenueBySourceChart({ data }: RevenueBySourceChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center text-[13px] text-[#6b7280]">
        No revenue by lead source recorded for this period.
      </div>
    );
  }

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
        >
          <CartesianGrid
            horizontal={false}
            stroke="#f3f4f6"
            strokeDasharray="3 3"
          />
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#6b7280", fontSize: 12 }}
            tickFormatter={(v: number) => formatAmount(v)}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={92}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#374151", fontSize: 13, fontWeight: 500 }}
          />
          <Tooltip
            cursor={{ fill: "#f8f9fa" }}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "#e5e7eb",
              borderRadius: "8px",
              fontSize: "13px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            }}
            formatter={(value) => [
              formatAmount(typeof value === "number" ? value : Number(value)),
              "Revenue won",
            ]}
          />
          <Bar
            dataKey="value"
            fill="#111111"
            radius={[0, 6, 6, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
