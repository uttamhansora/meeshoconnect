"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MonthlyChart, ProductProfitChart, StatusChart } from "@/components/DashboardCharts";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, EmptyState, KpiCard, Money, PageHeader } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inr, inrExact, monthLabel, pct } from "@/lib/format";

type DashboardData = {
  kpis: Record<string, number>;
  products: {
    sku: string;
    productName: string;
    profit: number;
    settlement: number;
    returnRate: number;
    result: string;
    costMissing: boolean;
  }[];
  monthly: { month: string; settlement: number; profit: number; ads: number }[];
  statusCounts: Record<string, number>;
  topProfit: { sku: string; productName: string; profit: number }[];
  topLoss: { sku: string; productName: string; profit: number }[];
  pending: { subOrderNo: string; productName: string; orderStatus: string; listedPrice: number }[];
};

export default function DashboardPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/dashboard?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load dashboard");
        setData(json);
        setError("");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [query, ready]);

  const kpis = data?.kpis;
  const empty = !loading && data && data.kpis.orders === 0 && data.kpis.paidOrders === 0;

  return (
    <div>
      <PageHeader
        eyebrow="Month-wise P&L"
        title="See what you actually earned"
        subtitle="Upload Meesho order CSVs and payment Excel files. Settlement is already net of fees, shipping, TCS and TDS. Add SKU cost to see real profit or loss."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />

      {error ? <Banner tone="error">{error}</Banner> : null}
      {kpis?.missingCostSkus ? (
        <Banner>
          {kpis.missingCostSkus} SKU{kpis.missingCostSkus === 1 ? "" : "s"} still have no cost price.{" "}
          <Link href="/costs" className="font-semibold underline">
            Add costs
          </Link>{" "}
          so profit and loss is accurate.
        </Banner>
      ) : null}

      {empty ? (
        <EmptyState
          title="No Meesho files yet"
          body="Start on the Upload page. You can drop multiple order CSVs and multiple payment Excel files for different months."
        />
      ) : null}

      {kpis && !empty ? (
        <>
          <section className={`card mb-4 p-6 ${kpis.netProfit >= 0 ? "bg-profit-soft" : "bg-loss-soft"}`}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">Total profit</div>
                <div className={`mt-2 font-display text-5xl ${kpis.netProfit >= 0 ? "text-profit" : "text-loss"}`}>
                  {inrExact(kpis.netProfit)}
                </div>
                <p className="mt-2 max-w-2xl text-sm text-ink-soft">
                  {monthLabel(month)} after settlement, SKU cost, packaging, ads, referral and compensation.
                  Order profit {inrExact(kpis.orderProfit)} · {kpis.profitOrders} profit orders · {kpis.lossOrders} loss orders.
                </p>
              </div>
              <Link href="/reports" className="rounded-full bg-ink px-4 py-2 text-sm text-white">
                Open complete profit report
              </Link>
            </div>
          </section>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Net profit"
              value={inr(kpis.netProfit)}
              hint={`${monthLabel(month)} · after ads and costs`}
              tone={kpis.netProfit >= 0 ? "profit" : "loss"}
            />
            <KpiCard label="Settlement received" value={inr(kpis.settlement)} hint={`${kpis.paidOrders} paid sub-orders`} />
            <KpiCard label="Product + packing cost" value={inr(kpis.cogs + kpis.packaging)} hint="Only counted from SKU costs you enter" />
            <KpiCard
              label="Ads deducted"
              value={inrExact(kpis.ads)}
              hint="Taken from the Ads Cost sheet"
              tone="rose"
            />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Products in profit" value={String(kpis.profitProducts)} tone="profit" hint="SKU totals above zero" />
            <KpiCard label="Products in loss" value={String(kpis.lossProducts)} tone="loss" hint="SKU totals below zero" />
            <KpiCard label="Return + RTO rate" value={pct(kpis.returnRate)} hint="Paid orders that came back" />
            <KpiCard
              label="Waiting for payment"
              value={String(kpis.pendingDelivered)}
              hint={`Delivered, not in payment file · ${inr(kpis.pendingValue)} listed`}
            />
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
            <section className="card p-5">
              <h2 className="font-display text-2xl">Month trend</h2>
              <p className="mb-3 text-sm text-ink-soft">Settlement vs net profit after ads.</p>
              <MonthlyChart data={data?.monthly || []} />
            </section>
            <section className="card p-5">
              <h2 className="font-display text-2xl">Order outcomes</h2>
              <p className="mb-3 text-sm text-ink-soft">Delivered, return, RTO and pending mix.</p>
              <StatusChart data={normalizeStatusCounts(data?.statusCounts || {})} />
            </section>
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl">Profit products</h2>
                <Link href="/products?result=profit" className="text-sm text-profit">
                  View all
                </Link>
              </div>
              <ProductList rows={data?.topProfit || []} empty="No profitable SKU yet. Add cost prices first." />
            </section>
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl">Loss products</h2>
                <Link href="/products?result=loss" className="text-sm text-loss">
                  View all
                </Link>
              </div>
              <ProductList rows={data?.topLoss || []} empty="No loss-making SKU in this month." loss />
            </section>
          </div>

          <section className="card mt-5 p-5">
            <h2 className="font-display text-2xl">SKU profit map</h2>
            <p className="mb-3 text-sm text-ink-soft">Green is profit. Red is loss. Sorted by rupee impact.</p>
            <ProductProfitChart
              data={[...(data?.products || [])]
                .sort((a, b) => Math.abs(b.profit) - Math.abs(a.profit))
                .slice(0, 10)
                .map((row) => ({ sku: row.sku, profit: row.profit }))}
            />
          </section>
        </>
      ) : null}

      {loading ? <div className="mt-6 text-sm text-ink-soft">Loading dashboard…</div> : null}
    </div>
  );
}

function normalizeStatusCounts(counts: Record<string, number>) {
  const merged: Record<string, number> = {};
  for (const [raw, value] of Object.entries(counts)) {
    const name = raw
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
    merged[name] = (merged[name] || 0) + value;
  }
  return Object.entries(merged).map(([name, value]) => ({ name, value }));
}

function ProductList({
  rows,
  empty,
  loss,
}: {
  rows: { sku: string; productName: string; profit: number }[];
  empty: string;
  loss?: boolean;
}) {
  if (!rows.length) return <p className="text-sm text-ink-soft">{empty}</p>;
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.sku} className="flex items-start justify-between gap-3 rounded-2xl bg-paper px-3 py-3">
          <div>
            <div className="font-semibold">{row.sku}</div>
            <div className="text-xs text-ink-soft">{row.productName}</div>
          </div>
          <div className={`text-right font-semibold ${loss ? "text-loss" : "text-profit"}`}>
            <Money value={row.profit} />
          </div>
        </div>
      ))}
    </div>
  );
}
