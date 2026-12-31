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
    const result = url.searchParams.get("result") || "all";
    const data = await buildPnl(month, basis);
    const products = data.products.filter((row) => result === "all" || row.result === result);
    return Response.json({ products, kpis: data.kpis });
  } catch (error) {
    return jsonError(error);
  }
}
