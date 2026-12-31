"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/DataTable";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, EmptyState, Money, PageHeader, ResultPill } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inrExact, monthLabel } from "@/lib/format";

type OrderRow = {
  subOrderNo: string;
  orderDate: string;
  sku: string;
  productName: string;
  customerState: string;
  paymentStatus: string;
  orderStatus: string;
  settlement: number;
  cogs: number;
  packagingCost: number;
  listedPrice: number;
  profit: number;
  result: string;
};

type ProductRow = {
  sku: string;
  productName: string;
  orders: number;
  settlement: number;
  cogs: number;
  packaging: number;
  profit: number;
  result: string;
};

type MonthRow = {
  month: string;
  orders: number;
  settlement: number;
  ads: number;
  extras?: number;
  profit: number;
};

export default function ReportsPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [kpis, setKpis] = useState<Record<string, number> | null>(null);
  const [states, setStates] = useState<{ state: string; orders: number; settlement: number; profit: number }[]>([]);
  const [pending, setPending] = useState<OrderRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [monthly, setMonthly] = useState<MonthRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    fetch(`/api/dashboard?${query}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load report");
        setKpis(json.kpis);
        setStates(json.states || []);
        setPending(json.pending || []);
        setOrders(json.orders || []);
        setProducts(json.products || []);
        setMonthly(json.monthly || []);
        setError("");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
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
        ["Total profit", kpis.netProfit],
      ]
    : [];

  const paidOrders = useMemo(() => orders.filter((row) => row.result !== "pending"), [orders]);
  const empty = !loading && kpis && kpis.orders === 0 && kpis.paidOrders === 0;

  return (
    <div>
      <PageHeader
        eyebrow="Complete report"
        title="See total profit in one place"
        subtitle="This report shows total profit, the full P&L statement, month-wise profit, product profit, and every paid order."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      {kpis?.missingCostSkus ? (
        <Banner>
          {kpis.missingCostSkus} SKU{kpis.missingCostSkus === 1 ? "" : "s"} still have no cost price. Profit uses ₹0 cost until you add SKU costs.
        </Banner>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-2">
        <a href={`/api/export?type=orders&${query}`} className="rounded-full bg-ink px-4 py-2 text-sm text-white">
          Export orders
        </a>
        <a href={`/api/export?type=products&${query}`} className="rounded-full bg-rose px-4 py-2 text-sm text-white">
          Export products
        </a>
        <a href={`/api/export?type=report&${query}`} className="rounded-full border border-line bg-card px-4 py-2 text-sm">
          Export complete report
        </a>
      </div>

      {empty ? (
        <EmptyState
          title="No profit to show yet"
          body="Upload Meesho order CSVs and payment Excel files first. Then this page will show total profit and the complete order and product report."
        />
      ) : null}

      {kpis && !empty ? (
        <>
          <section className={`card mb-5 p-6 ${kpis.netProfit >= 0 ? "bg-profit-soft" : "bg-loss-soft"}`}>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">Total profit</div>
            <div className={`mt-2 font-display text-5xl ${kpis.netProfit >= 0 ? "text-profit" : "text-loss"}`}>
              {inrExact(kpis.netProfit)}
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              {monthLabel(month)} · {kpis.paidOrders} paid orders · {kpis.profitOrders} in profit · {kpis.lossOrders} in loss
            </p>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-2xl">{monthLabel(month)} statement</h2>
            <div className="mt-4 space-y-2">
              {lines.map(([label, value]) => (
                <div
                  key={String(label)}
                  className={`flex items-center justify-between border-b border-line py-2 text-sm ${
                    label === "Total profit" ? "font-semibold" : ""
                  }`}
                >
                  <span>{label}</span>
                  <Money value={Number(value)} />
                </div>
              ))}
            </div>
          </section>

          <div className="mt-5">
            <h2 className="mb-3 font-display text-2xl">Month-wise profit</h2>
            <DataTable
              rows={monthly}
              rowKey={(row) => row.month}
              resetKey={query}
              searchPlaceholder="Search month"
              searchText={(row) => `${row.month} ${monthLabel(row.month)}`}
              empty="No monthly rows."
              defaultPageSize={10}
              columns={[
                { key: "month", header: "Month", sortable: true, sortValue: (row) => row.month, render: (row) => monthLabel(row.month) },
                { key: "orders", header: "Paid orders", align: "right", sortable: true, sortValue: (row) => row.orders, render: (row) => row.orders },
                {
                  key: "settlement",
                  header: "Settlement",
                  align: "right",
                  sortable: true,
                  sortValue: (row) => row.settlement,
                  render: (row) => inrExact(row.settlement),
                },
                { key: "ads", header: "Ads", align: "right", sortable: true, sortValue: (row) => row.ads, render: (row) => inrExact(row.ads) },
                {
                  key: "profit",
                  header: "Total profit",
                  align: "right",
                  sortable: true,
                  sortValue: (row) => row.profit,
                  render: (row) => <Money value={row.profit} />,
                },
              ]}
            />
          </div>

          <div className="mt-5">
            <h2 className="mb-3 font-display text-2xl">Product-wise profit</h2>
            <DataTable
              rows={products}
              rowKey={(row) => row.sku}
              resetKey={query}
              searchPlaceholder="Search SKU or product"
              searchText={(row) => `${row.sku} ${row.productName} ${row.result}`}
              empty="No products in this view."
              columns={[
                { key: "sku", header: "SKU", sortable: true, sortValue: (row) => row.sku, render: (row) => row.sku },
                {
                  key: "productName",
                  header: "Product",
                  sortable: true,
                  sortValue: (row) => row.productName,
                  render: (row) => <div className="max-w-sm text-ink-soft">{row.productName}</div>,
                },
                { key: "orders", header: "Orders", align: "right", sortable: true, sortValue: (row) => row.orders, render: (row) => row.orders },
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
                { key: "result", header: "Result", sortable: true, sortValue: (row) => row.result, render: (row) => <ResultPill result={row.result} /> },
              ]}
            />
          </div>

          <div className="mt-5">
            <h2 className="mb-3 font-display text-2xl">Order-wise profit</h2>
            <DataTable
              rows={paidOrders}
              rowKey={(row) => row.subOrderNo}
              resetKey={query}
              searchPlaceholder="Search order, SKU, product, state"
              searchText={(row) => `${row.subOrderNo} ${row.sku} ${row.productName} ${row.customerState} ${row.paymentStatus}`}
              empty="No paid orders in this view."
              columns={[
                {
                  key: "subOrderNo",
                  header: "Sub order",
                  sortable: true,
                  sortValue: (row) => row.subOrderNo,
                  render: (row) => (
                    <>
                      <div className="font-medium">{row.subOrderNo}</div>
                      <div className="text-xs text-ink-soft">
                        {row.orderDate} · {row.customerState || "—"}
                      </div>
                    </>
                  ),
                },
                {
                  key: "sku",
                  header: "Product",
                  sortable: true,
                  sortValue: (row) => row.sku,
                  render: (row) => (
                    <>
                      <div>{row.sku}</div>
                      <div className="max-w-xs text-xs text-ink-soft">{row.productName}</div>
                    </>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  sortable: true,
                  sortValue: (row) => row.paymentStatus || row.orderStatus,
                  render: (row) => row.paymentStatus || row.orderStatus,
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
                  sortValue: (row) => row.cogs + row.packagingCost,
                  render: (row) => inrExact(row.cogs + row.packagingCost),
                },
                {
                  key: "profit",
                  header: "Profit",
                  align: "right",
                  sortable: true,
                  sortValue: (row) => row.profit,
                  render: (row) => <Money value={row.profit} />,
                },
                { key: "result", header: "Result", sortable: true, sortValue: (row) => row.result, render: (row) => <ResultPill result={row.result} /> },
              ]}
            />
          </div>

          <div className="mt-5">
            <h2 className="mb-3 font-display text-2xl">State-wise profit</h2>
            <DataTable
              rows={states}
              rowKey={(row) => row.state}
              resetKey={query}
              searchPlaceholder="Search state"
              searchText={(row) => row.state}
              empty="No state rows."
              columns={[
                { key: "state", header: "State", sortable: true, sortValue: (row) => row.state, render: (row) => row.state },
                { key: "orders", header: "Orders", align: "right", sortable: true, sortValue: (row) => row.orders, render: (row) => row.orders },
                {
                  key: "settlement",
                  header: "Settlement",
                  align: "right",
                  sortable: true,
                  sortValue: (row) => row.settlement,
                  render: (row) => inrExact(row.settlement),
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

          <div className="mt-5">
            <h2 className="mb-3 font-display text-2xl">Orders still waiting for payment</h2>
            <DataTable
              rows={pending}
              rowKey={(row) => row.subOrderNo}
              resetKey={query}
              searchPlaceholder="Search pending order or product"
              searchText={(row) => `${row.subOrderNo} ${row.productName} ${row.orderStatus}`}
              empty="Every uploaded order in this view has a payment row."
              columns={[
                { key: "subOrderNo", header: "Sub order", sortable: true, sortValue: (row) => row.subOrderNo, render: (row) => row.subOrderNo },
                { key: "productName", header: "Product", sortable: true, sortValue: (row) => row.productName, render: (row) => row.productName },
                { key: "orderStatus", header: "Status", sortable: true, sortValue: (row) => row.orderStatus, render: (row) => row.orderStatus },
                {
                  key: "listedPrice",
                  header: "Listed price",
                  align: "right",
                  sortable: true,
                  sortValue: (row) => row.listedPrice,
                  render: (row) => inrExact(row.listedPrice),
                },
              ]}
            />
          </div>
        </>
      ) : null}

      {loading ? <div className="mt-6 text-sm text-ink-soft">Loading profit report…</div> : null}
    </div>
  );
}
