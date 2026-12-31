import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/http";
import { listMonths } from "@/lib/pnl";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const months = await listMonths();
    return Response.json({ months });
  } catch (error) {
    return jsonError(error);
  }
}
