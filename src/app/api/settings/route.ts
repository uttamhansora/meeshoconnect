import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/http";
import { Settings, getSettings } from "@/lib/models";
import { toNumber } from "@/lib/numbers";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const settings = await getSettings();
    return Response.json({ settings });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const body = (await request.json()) as {
      defaultPackagingCost?: number;
      returnStockLossPct?: number;
      rtoStockLossPct?: number;
    };
    const settings = await Settings.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          defaultPackagingCost: toNumber(body.defaultPackagingCost),
          returnStockLossPct: Math.min(100, Math.max(0, toNumber(body.returnStockLossPct))),
          rtoStockLossPct: Math.min(100, Math.max(0, toNumber(body.rtoStockLossPct))),
        },
      },
      { upsert: true, new: true },
    ).lean();
    return Response.json({ settings });
  } catch (error) {
    return jsonError(error);
  }
}
