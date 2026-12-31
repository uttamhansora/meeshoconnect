"use client";

import { useEffect, useState } from "react";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, Money, PageHeader } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inrExact, monthLabel } from "@/lib/format";

export default function ReportsPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [kpis, setKpis] = useState<Record<string, number> | null>(null);
  const [states, setStates] = useState<{ state: string; orders: number; settlement: number; profit: number }[]>([]);
  const [pending, setPending] = useState<{ subOrderNo: string; productName: string; orderStatus: string; listedPrice: number }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/dashboard?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load report");
        setKpis(json.kpis);
        setStates(json.states || []);
        setPending(json.pending || []);
        setError("");
      })
      .catch((err: Error) => setError(err.message));
  }, [query, ready]);

  const lines = kpis
    ? [
        ["Settlement received", kpis.settlement],
        ["Product cost", -kpis.cogs],
        ["Packaging", -kpis.packaging],
        ["Order profit", kpis.orderProfit],
        ["Ads", kpis.ads],
        ["Referral", kpis.referral],
        ["Compensation / recovery", kpis.compensation],
        ["Net profit", kpis.netProfit],
      ]
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Statement"
        title="Monthly profit and loss report"
        subtitle="A simple statement you can read without opening Excel. Export order or product CSVs if you want to share the numbers."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      <div className="mb-4 flex flex-wrap gap-2">
        <a href={`/api/export?type=orders&${query}`} className="rounded-full bg-ink px-4 py-2 text-sm text-white">
          Export orders
        </a>
        <a href={`/api/export?type=products&${query}`} className="rounded-full bg-rose px-4 py-2 text-sm text-white">
          Export products
        </a>
      </div>

      <section className="card p-5">
        <h2 className="font-display text-2xl">{monthLabel(month)} statement</h2>
        <div className="mt-4 space-y-2">
          {lines.map(([label, value]) => (
            <div key={String(label)} className="flex items-center justify-between border-b border-line py-2 text-sm">
              <span>{label}</span>
              <Money value={Number(value)} />
            </div>
          ))}
        </div>
      </section>

      <section className="card mt-5 table-wrap">
        <div className="px-5 pt-5 font-display text-2xl">State-wise result</div>
        <table className="data">
          <thead>
            <tr>
              <th>State</th>
              <th>Orders</th>
              <th>Settlement</th>
              <th>Profit</th>
            </tr>
          </thead>
          <tbody>
            {states.map((row) => (
              <tr key={row.state}>
                <td>{row.state}</td>
                <td>{row.orders}</td>
                <td>{inrExact(row.settlement)}</td>
                <td>
                  <Money value={row.profit} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card mt-5 table-wrap">
        <div className="px-5 pt-5 font-display text-2xl">Orders still waiting for payment</div>
        <table className="data">
          <thead>
            <tr>
              <th>Sub order</th>
              <th>Product</th>
              <th>Status</th>
              <th>Listed price</th>
            </tr>
          </thead>
          <tbody>
            {pending.slice(0, 50).map((row) => (
              <tr key={row.subOrderNo}>
                <td>{row.subOrderNo}</td>
                <td>{row.productName}</td>
                <td>{row.orderStatus}</td>
                <td>{inrExact(row.listedPrice)}</td>
              </tr>
            ))}
            {!pending.length ? (
              <tr>
                <td colSpan={4} className="text-ink-soft">
                  Every uploaded order in this view has a payment row.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}
