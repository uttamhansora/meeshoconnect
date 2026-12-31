"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/DataTable";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, KpiCard, Money, PageHeader } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inr, pct } from "@/lib/format";

type ProductRow = {
  sku: string;
  productName: string;
  orders: number;
  returns: number;
  rto: number;
  returnRate: number;
  profit: number;
  settlement: number;
};

export default function ReturnsPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [kpis, setKpis] = useState<Record<string, number>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/products?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load returns");
        setProducts((json.products || []).sort((a: ProductRow, b: ProductRow) => b.returnRate - a.returnRate));
        setKpis(json.kpis || {});
        setError("");
      })
      .catch((err: Error) => setError(err.message));
  }, [query, ready]);

  return (
    <div>
      <PageHeader
        eyebrow="Leakage"
        title="Returns and RTO by product"
        subtitle="High return SKUs often look busy but lose money because reverse shipping is already cut from settlement."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <KpiCard label="Return + RTO rate" value={pct(kpis.returnRate)} />
        <KpiCard label="Return shipping" value={inr(kpis.returnShipping)} tone="loss" />
        <KpiCard label="Forward shipping" value={inr(kpis.shipping)} />
      </div>
      <DataTable
        rows={products}
        rowKey={(row) => row.sku}
        resetKey={query}
        searchPlaceholder="Search SKU or product"
        searchText={(row) => `${row.sku} ${row.productName}`}
        empty="No return rows for this month."
        columns={[
          {
            key: "sku",
            header: "SKU",
            sortable: true,
            sortValue: (row) => row.sku,
            render: (row) => (
              <>
                <div className="font-medium">{row.sku}</div>
                <div className="text-xs text-ink-soft">{row.productName}</div>
              </>
            ),
          },
          { key: "orders", header: "Orders", align: "right", sortable: true, sortValue: (row) => row.orders, render: (row) => row.orders },
          { key: "returns", header: "Returns", align: "right", sortable: true, sortValue: (row) => row.returns, render: (row) => row.returns },
          { key: "rto", header: "RTO", align: "right", sortable: true, sortValue: (row) => row.rto, render: (row) => row.rto },
          {
            key: "returnRate",
            header: "Return rate",
            align: "right",
            sortable: true,
            sortValue: (row) => row.returnRate,
            render: (row) => <span className={row.returnRate >= 20 ? "font-semibold text-loss" : ""}>{pct(row.returnRate)}</span>,
          },
          {
            key: "settlement",
            header: "Settlement",
            align: "right",
            sortable: true,
            sortValue: (row) => row.settlement,
            render: (row) => inr(row.settlement),
          },
          {
            key: "profit",
            header: "Profit",
            align: "right",
            sortable: true,
            sortValue: (row) => row.profit,
            render: (row) => <Money value={row.profit} />,
          },
        ]}
      />
    </div>
  );
}
