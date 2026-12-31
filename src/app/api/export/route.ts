import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError, monthParams } from "@/lib/http";
import { buildPnl } from "@/lib/pnl";

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const url = new URL(request.url);
    const type = url.searchParams.get("type") || "orders";
    const { month, basis } = monthParams(request);
    const data = await buildPnl(month, basis);

    let header: string[] = [];
    let lines: string[][] = [];

    if (type === "products") {
      header = ["SKU", "Product", "Orders", "Delivered", "Returns", "RTO", "Settlement", "COGS", "Packaging", "Profit", "Margin %", "Return %", "Result"];
      lines = data.products.map((row) => [
        row.sku,
        row.productName,
        row.orders,
        row.delivered,
        row.returns,
        row.rto,
        row.settlement,
        row.cogs,
        row.packaging,
        row.profit,
        row.marginPct,
        row.returnRate,
        row.result,
      ].map(String));
    } else if (type === "report") {
      header = ["Section", "Name", "Orders", "Settlement", "Cost", "Profit", "Result"];
      lines = [
        ["Total", "Net profit", data.kpis.paidOrders, data.kpis.settlement, data.kpis.cogs + data.kpis.packaging, data.kpis.netProfit, data.kpis.netProfit >= 0 ? "profit" : "loss"],
        ["Total", "Order profit", data.kpis.paidOrders, data.kpis.settlement, data.kpis.cogs + data.kpis.packaging, data.kpis.orderProfit, ""],
        ["Total", "Ads", "", "", "", data.kpis.ads, ""],
        ["Total", "Referral", "", "", "", data.kpis.referral, ""],
        ["Total", "Compensation", "", "", "", data.kpis.compensation, ""],
        ...data.monthly.map((row) => ["Month", row.month, row.orders, row.settlement, "", row.profit, row.profit >= 0 ? "profit" : "loss"]),
        ...data.products.map((row) => ["Product", `${row.sku} ${row.productName}`, row.orders, row.settlement, row.cogs + row.packaging, row.profit, row.result]),
        ...data.orders
          .filter((row) => row.paid)
          .map((row) => ["Order", `${row.subOrderNo} ${row.sku}`, 1, row.settlement, row.cogs + row.packagingCost, row.profit, row.result]),
      ].map((row) => row.map(String));
    } else {
      header = ["Sub Order No", "Order Date", "Payment Date", "SKU", "Product", "State", "Order Status", "Payment Status", "Listed Price", "Settlement", "COGS", "Packaging", "Profit", "Result"];
      lines = data.orders.map((row) => [
        row.subOrderNo,
        row.orderDate,
        row.paymentDate,
        row.sku,
        row.productName,
        row.customerState,
        row.orderStatus,
        row.paymentStatus,
        row.listedPrice,
        row.settlement,
        row.cogs,
        row.packagingCost,
        row.profit,
        row.result,
      ].map(String));
    }

    const csv = [header, ...lines].map((row) => row.map(csvEscape).join(",")).join("\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="meesho-${type}-${month || "all"}.csv"`,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
