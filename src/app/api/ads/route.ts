import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError, monthParams } from "@/lib/http";
import { buildPnl } from "@/lib/pnl";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const { month, basis } = monthParams(request);
    const data = await buildPnl(month, basis);
    return Response.json({ ads: data.ads, adjustments: data.adjustments, kpis: data.kpis });
  } catch (error) {
    return jsonError(error);
  }
}
