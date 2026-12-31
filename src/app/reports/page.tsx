"use client";

import { useEffect, useMemo, useState } from "react";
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
  const [pending, setPending] = useState<{ subOrderNo: string; productName: string; orderStatus: string; listedPrice: number }[]>([]);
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

          <section className="card mt-5 table-wrap">
            <div className="px-5 pt-5 font-display text-2xl">Month-wise profit</div>
            <table className="data">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Paid orders</th>
                  <th>Settlement</th>
                  <th>Ads</th>
                  <th>Total profit</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map((row) => (
                  <tr key={row.month}>
                    <td>{monthLabel(row.month)}</td>
                    <td>{row.orders}</td>
                    <td>{inrExact(row.settlement)}</td>
                    <td>{inrExact(row.ads)}</td>
                    <td>
                      <Money value={row.profit} />
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="font-semibold">All months</td>
                  <td className="font-semibold">{monthly.reduce((sum, row) => sum + row.orders, 0)}</td>
                  <td className="font-semibold">{inrExact(monthly.reduce((sum, row) => sum + row.settlement, 0))}</td>
                  <td className="font-semibold">{inrExact(monthly.reduce((sum, row) => sum + row.ads, 0))}</td>
                  <td className="font-semibold">
                    <Money value={monthly.reduce((sum, row) => sum + row.profit, 0)} />
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="card mt-5 table-wrap">
            <div className="px-5 pt-5 font-display text-2xl">Product-wise profit</div>
            <table className="data">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Orders</th>
                  <th>Settlement</th>
                  <th>Cost</th>
                  <th>Profit</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {products.map((row) => (
                  <tr key={row.sku}>
                    <td>{row.sku}</td>
                    <td>{row.productName}</td>
                    <td>{row.orders}</td>
                    <td>{inrExact(row.settlement)}</td>
                    <td>{inrExact(row.cogs + row.packaging)}</td>
                    <td>
                      <Money value={row.profit} />
                    </td>
                    <td>
                      <ResultPill result={row.result} />
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="font-semibold" colSpan={2}>
                    Total
                  </td>
                  <td className="font-semibold">{products.reduce((sum, row) => sum + row.orders, 0)}</td>
                  <td className="font-semibold">{inrExact(products.reduce((sum, row) => sum + row.settlement, 0))}</td>
                  <td className="font-semibold">
                    {inrExact(products.reduce((sum, row) => sum + row.cogs + row.packaging, 0))}
                  </td>
                  <td className="font-semibold">
                    <Money value={products.reduce((sum, row) => sum + row.profit, 0)} />
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          </section>

          <section className="card mt-5 table-wrap">
            <div className="px-5 pt-5 font-display text-2xl">Order-wise profit</div>
            <table className="data">
              <thead>
                <tr>
                  <th>Sub order</th>
                  <th>Product</th>
                  <th>Status</th>
                  <th>Settlement</th>
                  <th>Cost</th>
                  <th>Profit</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {paidOrders.map((row) => (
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
                    <td>{row.paymentStatus || row.orderStatus}</td>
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
                <tr>
                  <td className="font-semibold" colSpan={3}>
                    Total paid orders
                  </td>
                  <td className="font-semibold">{inrExact(paidOrders.reduce((sum, row) => sum + row.settlement, 0))}</td>
                  <td className="font-semibold">
                    {inrExact(paidOrders.reduce((sum, row) => sum + row.cogs + row.packagingCost, 0))}
                  </td>
                  <td className="font-semibold">
                    <Money value={paidOrders.reduce((sum, row) => sum + row.profit, 0)} />
                  </td>
                  <td />
                </tr>
              </tbody>
            </table>
          </section>

          <section className="card mt-5 table-wrap">
            <div className="px-5 pt-5 font-display text-2xl">State-wise profit</div>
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
        </>
      ) : null}

      {loading ? <div className="mt-6 text-sm text-ink-soft">Loading profit report…</div> : null}
    </div>
  );
}
