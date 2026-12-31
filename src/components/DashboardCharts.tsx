"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { inr } from "@/lib/format";

const STATUS_COLORS = ["#0f7a4a", "#b4235a", "#b5812f", "#3f6f8c", "#c2413b", "#6d6458"];

export function MonthlyChart({
  data,
}: {
  data: { month: string; settlement: number; profit: number; ads: number }[];
}) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid stroke="#eadfce" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip formatter={(value) => inr(Number(value || 0), 0)} />
          <Legend />
          <Bar dataKey="settlement" name="Settlement" fill="#3f6f8c" radius={[8, 8, 0, 0]} />
          <Bar dataKey="profit" name="Net profit" fill="#0f7a4a" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={90} paddingAngle={3}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProductProfitChart({
  data,
}: {
  data: { sku: string; profit: number }[];
}) {
  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
          <CartesianGrid stroke="#eadfce" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="sku" width={110} tick={{ fontSize: 11 }} />
          <Tooltip formatter={(value) => inr(Number(value || 0), 0)} />
          <Bar dataKey="profit" radius={[0, 8, 8, 0]}>
            {data.map((entry) => (
              <Cell key={entry.sku} fill={entry.profit >= 0 ? "#0f7a4a" : "#c2413b"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
