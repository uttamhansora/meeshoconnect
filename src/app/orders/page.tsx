"use client";

import { useEffect, useState } from "react";
import { MonthFilters } from "@/components/MonthFilters";
import { Banner, Money, PageHeader, ResultPill } from "@/components/ui";
import { usePnlQuery } from "@/hooks/usePnlQuery";
import { inrExact } from "@/lib/format";

type OrderRow = {
  subOrderNo: string;
  orderDate: string;
  paymentDate: string;
  sku: string;
  productName: string;
  customerState: string;
  orderStatus: string;
  paymentStatus: string;
  listedPrice: number;
  settlement: number;
  cogs: number;
  packagingCost: number;
  profit: number;
  result: string;
};

export default function OrdersPage() {
  const { months, month, setMonth, basis, setBasis, query, ready } = usePnlQuery();
  const [q, setQ] = useState("");
  const [result, setResult] = useState("all");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [kpis, setKpis] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(query);
    if (q) params.set("q", q);
    if (result !== "all") params.set("result", result);
    fetch(`/api/orders?${params}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load orders");
        setOrders(json.orders || []);
        setKpis(json.kpis || null);
        setError("");
      })
      .catch((err: Error) => setError(err.message));
  }, [query, q, result, ready]);

  return (
    <div>
      <PageHeader
        eyebrow="Order wise"
        title="Profit and loss by sub-order"
        subtitle="Each row is one Meesho sub-order. Settlement is matched from the payment file. Pending means the order is uploaded but Meesho has not paid it yet."
        actions={<MonthFilters months={months} month={month} basis={basis} onMonth={setMonth} onBasis={setBasis} />}
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      {kpis ? (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className={`card p-4 ${kpis.netProfit >= 0 ? "bg-profit-soft" : "bg-loss-soft"}`}>
            <div className="text-xs uppercase tracking-[0.14em] text-ink-soft">Total profit</div>
            <div className="mt-2 font-display text-3xl">
              <Money value={kpis.netProfit} />
            </div>
          </div>
          <div className="card p-4">
            <div className="text-xs uppercase tracking-[0.14em] text-ink-soft">Order profit</div>
            <div className="mt-2 font-display text-3xl">
              <Money value={kpis.orderProfit} />
            </div>
          </div>
          <div className="card bg-profit-soft p-4">
            <div className="text-xs uppercase tracking-[0.14em] text-profit">Profit orders</div>
            <div className="mt-2 font-display text-3xl">{kpis.profitOrders}</div>
          </div>
          <div className="card bg-loss-soft p-4">
            <div className="text-xs uppercase tracking-[0.14em] text-loss">Loss orders</div>
            <div className="mt-2 font-display text-3xl">{kpis.lossOrders}</div>
          </div>
        </div>
      ) : null}
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search order, SKU, product, state"
          className="min-w-64 flex-1 rounded-full border border-line bg-card px-4 py-2 text-sm"
        />
        <select value={result} onChange={(event) => setResult(event.target.value)} className="rounded-full border border-line bg-card px-4 py-2 text-sm">
          <option value="all">All results</option>
          <option value="profit">Profit</option>
          <option value="loss">Loss</option>
          <option value="pending">Pending payment</option>
        </select>
        <a href={`/api/export?type=orders&${query}`} className="rounded-full bg-ink px-4 py-2 text-sm text-white">
          Export CSV
        </a>
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Sub order</th>
              <th>Product</th>
              <th>Status</th>
              <th>Listed</th>
              <th>Settlement</th>
              <th>Cost</th>
              <th>Profit</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((row) => (
              <tr key={row.subOrderNo}>
                <td>
                  <div className="font-medium">{row.subOrderNo}</div>
                  <div className="text-xs text-ink-soft">
                    {row.orderDate} · {row.customerState || "—"}
                  </div>
                </td>
                <td>
                  <div>{row.sku}</div>
                  <div className="max-w-xs text-xs text-ink-soft">{row.productName}</div>
                </td>
                <td>
                  <div>{row.paymentStatus || row.orderStatus}</div>
                  <div className="text-xs text-ink-soft">{row.paymentDate || "Unpaid"}</div>
                </td>
                <td>{inrExact(row.listedPrice)}</td>
                <td>{inrExact(row.settlement)}</td>
                <td>{inrExact(row.cogs + row.packagingCost)}</td>
                <td>
                  <Money value={row.profit} />
                </td>
                <td>
                  <ResultPill result={row.result} />
                </td>
              </tr>
            ))}
            {!orders.length ? (
              <tr>
                <td colSpan={8} className="text-ink-soft">
                  No orders for this filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
