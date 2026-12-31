"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, Money, PageHeader, ResultPill } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inrExact, pct } from "@/lib/format";

type ProductRow = {
  sku: string;
  productName: string;
  orders: number;
  delivered: number;
  returns: number;
  rto: number;
  settlement: number;
  cogs: number;
  packaging: number;
  profit: number;
  marginPct: number;
  returnRate: number;
  costMissing: boolean;
  result: string;
};

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-soft">Loading products…</div>}>
      <ProductsView />
    </Suspense>
  );
}

function ProductsView() {
  const searchParams = useSearchParams();
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [result, setResult] = useState(searchParams.get("result") || "all");
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [profitCount, setProfitCount] = useState(0);
  const [lossCount, setLossCount] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/products?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load products");
        const rows = (json.products || []) as ProductRow[];
        setProfitCount(rows.filter((row) => row.result === "profit").length);
        setLossCount(rows.filter((row) => row.result === "loss").length);
        setTotalProfit(rows.reduce((sum, row) => sum + row.profit, 0));
        setProducts(result === "all" ? rows : rows.filter((row) => row.result === result));
        setError("");
      })
      .catch((err: Error) => setError(err.message));
  }, [query, result, ready]);

  return (
    <div>
      <PageHeader
        eyebrow="SKU wise"
        title="Which products make money"
        subtitle="Green cards are profitable SKUs. Red cards are losing money after settlement, returns and your cost price."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}

      <div className="mb-4 flex flex-wrap gap-2">
        {["all", "profit", "loss"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setResult(item)}
            className={`rounded-full px-4 py-2 text-sm capitalize ${result === item ? "bg-ink text-white" : "border border-line bg-card"}`}
          >
            {item}
          </button>
        ))}
        <a href={`/api/export?type=products&${query}`} className="rounded-full bg-rose px-4 py-2 text-sm text-white">
          Export CSV
        </a>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <div className={`card p-4 ${totalProfit >= 0 ? "bg-profit-soft" : "bg-loss-soft"}`}>
          <div className="text-xs uppercase tracking-[0.14em] text-ink-soft">Total product profit</div>
          <div className="mt-1 font-display text-3xl">
            <Money value={totalProfit} />
          </div>
        </div>
        <div className="card bg-profit-soft p-4">
          <div className="text-xs uppercase tracking-[0.14em] text-profit">In profit</div>
          <div className="mt-1 font-display text-3xl">{profitCount} products</div>
        </div>
        <div className="card bg-loss-soft p-4">
          <div className="text-xs uppercase tracking-[0.14em] text-loss">In loss</div>
          <div className="mt-1 font-display text-3xl">{lossCount} products</div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {products.map((row) => (
          <article key={row.sku} className={`card p-4 ${row.result === "loss" ? "bg-loss-soft" : row.result === "profit" ? "bg-profit-soft" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{row.sku}</div>
                <div className="mt-1 text-xs text-ink-soft">{row.productName}</div>
              </div>
              <ResultPill result={row.result} />
            </div>
            <div className="mt-4 font-display text-3xl">
              <Money value={row.profit} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-soft">
              <div>Orders {row.orders}</div>
              <div>Return {pct(row.returnRate)}</div>
              <div>Settlement {inrExact(row.settlement)}</div>
              <div>Cost {inrExact(row.cogs + row.packaging)}</div>
            </div>
            {row.costMissing ? <div className="mt-3 text-xs font-semibold text-gold">Cost price missing</div> : null}
          </article>
        ))}
      </div>
    </div>
  );
}
