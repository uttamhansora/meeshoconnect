"use client";

import { monthLabel } from "@/lib/format";

type Props = {
  months: string[];
  month: string;
  basis: "order" | "payment";
  onMonth: (month: string) => void;
  onBasis: (basis: "order" | "payment") => void;
};

export function MonthFilters({ months, month, basis, onMonth, onBasis }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={month}
        onChange={(event) => onMonth(event.target.value)}
        className="rounded-full border border-line bg-card px-4 py-2 text-sm"
      >
        <option value="all">All months</option>
        {months.map((item) => (
          <option key={item} value={item}>
            {monthLabel(item)}
          </option>
        ))}
      </select>
      <div className="flex rounded-full border border-line bg-card p-1 text-sm">
        <button
          type="button"
          onClick={() => onBasis("order")}
          className={`rounded-full px-3 py-1.5 ${basis === "order" ? "bg-ink text-white" : "text-ink-soft"}`}
        >
          Order month
        </button>
        <button
          type="button"
          onClick={() => onBasis("payment")}
          className={`rounded-full px-3 py-1.5 ${basis === "payment" ? "bg-ink text-white" : "text-ink-soft"}`}
        >
          Payment month
        </button>
      </div>
    </div>
  );
}
