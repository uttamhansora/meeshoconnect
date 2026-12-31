import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/http";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    return Response.json({ ok: true, db: "connected" });
  } catch (error) {
    return jsonError(error, 503);
  }
}
