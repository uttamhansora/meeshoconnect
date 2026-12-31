import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError, monthParams } from "@/lib/http";
import { buildPnl } from "@/lib/pnl";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const url = new URL(request.url);
    const { month, basis } = monthParams(request);
    const q = (url.searchParams.get("q") || "").toLowerCase();
    const result = url.searchParams.get("result") || "all";
    const status = (url.searchParams.get("status") || "").toLowerCase();
    const data = await buildPnl(month, basis);
    const orders = data.orders.filter((row) => {
      const hay = `${row.subOrderNo} ${row.sku} ${row.productName} ${row.customerState}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (result !== "all" && row.result !== result) return false;
      if (status && !(row.paymentStatus || row.orderStatus).toLowerCase().includes(status)) return false;
      return true;
    });
    return Response.json({ orders, kpis: data.kpis });
  } catch (error) {
    return jsonError(error);
  }
}
