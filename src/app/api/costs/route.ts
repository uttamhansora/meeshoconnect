import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/http";
import { SkuCost } from "@/lib/models";
import { toNumber } from "@/lib/numbers";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const costs = await SkuCost.find().sort({ sku: 1 }).lean();
    return Response.json({ costs });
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
      costs?: { sku: string; productName?: string; costPrice?: number; packagingCost?: number }[];
    };
    const costs = body.costs || [];
    if (!costs.length) return Response.json({ error: "No SKU costs provided" }, { status: 400 });

    await SkuCost.bulkWrite(
      costs
        .filter((item) => item.sku)
        .map((item) => ({
          updateOne: {
            filter: { sku: item.sku },
            update: {
              $set: {
                sku: item.sku,
                productName: item.productName || "",
                costPrice: toNumber(item.costPrice),
                packagingCost: toNumber(item.packagingCost),
              },
            },
            upsert: true,
          },
        })),
    );

    const saved = await SkuCost.find().sort({ sku: 1 }).lean();
    return Response.json({ costs: saved });
  } catch (error) {
    return jsonError(error);
  }
}
