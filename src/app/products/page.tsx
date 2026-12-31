"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DataTable } from "@/components/DataTable";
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
        subtitle="The table shows every SKU after settlement, returns and your cost price. Sort or search to find profit and loss quickly."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}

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

      <DataTable
        rows={products}
        rowKey={(row) => row.sku}
        resetKey={`${query}-${result}`}
        searchPlaceholder="Search SKU or product"
        searchText={(row) => `${row.sku} ${row.productName} ${row.result}`}
        empty="No products for this filter."
        toolbar={
          <>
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
          </>
        }
        columns={[
          {
            key: "sku",
            header: "SKU",
            sortable: true,
            sortValue: (row) => row.sku,
            render: (row) => (
              <>
                <div className="font-medium">{row.sku}</div>
                {row.costMissing ? <div className="text-xs font-semibold text-gold">Cost price missing</div> : null}
              </>
            ),
          },
          {
            key: "productName",
            header: "Product",
            sortable: true,
            sortValue: (row) => row.productName,
            render: (row) => <div className="max-w-sm text-ink-soft">{row.productName}</div>,
          },
          { key: "orders", header: "Orders", align: "right", sortable: true, sortValue: (row) => row.orders, render: (row) => row.orders },
          { key: "delivered", header: "Delivered", align: "right", sortable: true, sortValue: (row) => row.delivered, render: (row) => row.delivered },
          { key: "returns", header: "Returns", align: "right", sortable: true, sortValue: (row) => row.returns, render: (row) => row.returns },
          { key: "rto", header: "RTO", align: "right", sortable: true, sortValue: (row) => row.rto, render: (row) => row.rto },
          {
            key: "returnRate",
            header: "Return %",
            align: "right",
            sortable: true,
            sortValue: (row) => row.returnRate,
            render: (row) => pct(row.returnRate),
          },
          {
            key: "settlement",
            header: "Settlement",
            align: "right",
            sortable: true,
            sortValue: (row) => row.settlement,
            render: (row) => inrExact(row.settlement),
          },
          {
            key: "cost",
            header: "Cost",
            align: "right",
            sortable: true,
            sortValue: (row) => row.cogs + row.packaging,
            render: (row) => inrExact(row.cogs + row.packaging),
          },
          {
            key: "profit",
            header: "Profit",
            align: "right",
            sortable: true,
            sortValue: (row) => row.profit,
            render: (row) => <Money value={row.profit} />,
          },
          {
            key: "marginPct",
            header: "Margin",
            align: "right",
            sortable: true,
            sortValue: (row) => row.marginPct,
            render: (row) => pct(row.marginPct),
          },
          {
            key: "result",
            header: "Result",
            sortable: true,
            sortValue: (row) => row.result,
            render: (row) => <ResultPill result={row.result} />,
          },
        ]}
      />
    </div>
  );
}
