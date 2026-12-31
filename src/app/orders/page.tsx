"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/DataTable";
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
  const [result, setResult] = useState("all");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [kpis, setKpis] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(query);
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
  }, [query, result, ready]);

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

      <DataTable
        rows={orders}
        rowKey={(row) => row.subOrderNo}
        resetKey={`${query}-${result}`}
        searchPlaceholder="Search order, SKU, product, state"
        searchText={(row) => `${row.subOrderNo} ${row.sku} ${row.productName} ${row.customerState} ${row.paymentStatus} ${row.orderStatus}`}
        empty="No orders for this filter."
        toolbar={
          <>
            <select value={result} onChange={(event) => setResult(event.target.value)} className="rounded-full border border-line bg-card px-4 py-2 text-sm">
              <option value="all">All results</option>
              <option value="profit">Profit</option>
              <option value="loss">Loss</option>
              <option value="pending">Pending payment</option>
            </select>
            <a href={`/api/export?type=orders&${query}`} className="rounded-full bg-ink px-4 py-2 text-sm text-white">
              Export CSV
            </a>
          </>
        }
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
            render: (row) => (
              <>
                <div>{row.paymentStatus || row.orderStatus}</div>
                <div className="text-xs text-ink-soft">{row.paymentDate || "Unpaid"}</div>
              </>
            ),
          },
          {
            key: "listedPrice",
            header: "Listed",
            align: "right",
            sortable: true,
            sortValue: (row) => row.listedPrice,
            render: (row) => inrExact(row.listedPrice),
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
