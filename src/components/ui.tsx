import { clsxProfit, inrExact } from "@/lib/format";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">{eyebrow}</div>
        <h1 className="mt-2 font-display text-4xl tracking-tight">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">{subtitle}</p>
      </div>
      {actions}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "profit" | "loss" | "rose";
}) {
  const tones = {
    neutral: "bg-card",
    profit: "bg-profit-soft",
    loss: "bg-loss-soft",
    rose: "bg-rose-soft",
  };
  return (
    <div className={`card p-4 ${tones[tone]}`}>
      <div className="text-xs uppercase tracking-[0.14em] text-ink-soft">{label}</div>
      <div className="mt-2 font-display text-3xl">{value}</div>
      {hint ? <div className="mt-2 text-xs text-ink-soft">{hint}</div> : null}
    </div>
  );
}

export function Money({ value }: { value: number }) {
  return <span className={clsxProfit(value)}>{inrExact(value)}</span>;
}

export function ResultPill({ result }: { result: string }) {
  const map: Record<string, string> = {
    profit: "bg-profit-soft text-profit",
    loss: "bg-loss-soft text-loss",
    pending: "bg-paper-2 text-ink-soft",
    breakeven: "bg-paper-2 text-ink-soft",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${map[result] || map.breakeven}`}>
      {result}
    </span>
  );
}

export function Banner({ children, tone = "warn" }: { children: React.ReactNode; tone?: "warn" | "error" | "ok" }) {
  const map = {
    warn: "border-[#e6d3a8] bg-[#fff6e4] text-[#7a5414]",
    error: "border-[#efc2be] bg-loss-soft text-loss",
    ok: "border-[#b7e0c8] bg-profit-soft text-profit",
  };
  return <div className={`mb-4 rounded-2xl border px-4 py-3 text-sm ${map[tone]}`}>{children}</div>;
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="card px-6 py-12 text-center">
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm text-ink-soft">{body}</p>
    </div>
  );
}
