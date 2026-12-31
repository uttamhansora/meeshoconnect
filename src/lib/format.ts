export function inr(value: number | null | undefined, digits = 0) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(amount);
}

export function inrExact(value: number | null | undefined) {
  return inr(value, 2);
}

export function pct(value: number | null | undefined) {
  return `${Number(value || 0).toFixed(1)}%`;
}

export function monthLabel(month: string) {
  if (!month || month === "all") return "All months";
  const [year, mon] = month.split("-");
  const date = new Date(Number(year), Number(mon) - 1, 1);
  return date.toLocaleString("en-IN", { month: "long", year: "numeric" });
}

export function clsxProfit(value: number) {
  if (value > 0) return "text-profit";
  if (value < 0) return "text-loss";
  return "text-ink-soft";
}
