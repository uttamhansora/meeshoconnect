import { Types } from "mongoose";
import { AdsCost, Adjustment, Order, PaymentLeg, SkuCost, Upload } from "./models";
import { collapseOrders, parseOrdersCsv } from "./parse-orders";
import { parsePaymentWorkbook } from "./parse-payments";

async function rememberSkus(items: { sku: string; productName: string }[]) {
  const ops = items
    .filter((item) => item.sku)
    .map((item) => ({
      updateOne: {
        filter: { sku: item.sku },
        update: { $setOnInsert: { sku: item.sku, costPrice: 0, packagingCost: 0 }, $set: { productName: item.productName } },
        upsert: true,
      },
    }));
  if (ops.length) await SkuCost.bulkWrite(ops, { ordered: false });
}

export async function ingestOrdersCsv(filename: string, text: string) {
  const parsed = parseOrdersCsv(text);
  const collapsed = collapseOrders(parsed);
  const months = [...new Set(collapsed.map((row) => row.orderMonth).filter(Boolean))];
  const upload = await Upload.create({
    type: "orders",
    filename,
    rowCount: collapsed.length,
    months,
    notes: `${parsed.length} CSV rows merged into ${collapsed.length} sub-orders`,
  });

  const ops = collapsed.map((row) => ({
    updateOne: {
      filter: { subOrderNo: row.subOrderNo },
      update: {
        $set: {
          catalogId: row.catalogId,
          orderDate: row.orderDate,
          orderMonth: row.orderMonth,
          status: row.status,
          statusHistory: row.statusHistory,
          orderSource: row.orderSource,
          customerState: row.customerState,
          productName: row.productName,
          sku: row.sku,
          size: row.size,
          quantity: row.quantity,
          listedPrice: row.listedPrice,
          discountedPrice: row.discountedPrice,
          packetId: row.packetId,
          lastUploadId: upload._id,
        },
      },
      upsert: true,
    },
  }));

  if (ops.length) await Order.bulkWrite(ops, { ordered: false });
  await rememberSkus(collapsed.map((row) => ({ sku: row.sku, productName: row.productName })));

  return {
    uploadId: String(upload._id),
    filename,
    csvRows: parsed.length,
    orders: collapsed.length,
    months,
  };
}

export async function ingestPaymentFile(filename: string, buffer: Buffer) {
  const parsed = parsePaymentWorkbook(buffer);
  const months = [
    ...new Set(
      [
        ...parsed.payments.map((row) => row.orderMonth),
        ...parsed.payments.map((row) => row.paymentMonth),
        ...parsed.ads.map((row) => row.durationMonth),
      ].filter(Boolean),
    ),
  ];

  const upload = await Upload.create({
    type: "payments",
    filename,
    rowCount: parsed.payments.length,
    months,
    notes: `${parsed.payments.length} payment rows, ${parsed.ads.length} ads rows`,
  });

  if (parsed.payments.length) {
    await PaymentLeg.bulkWrite(
      parsed.payments.map((row) => ({
        updateOne: {
          filter: { legKey: row.legKey },
          update: { $set: { ...row, lastUploadId: upload._id } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  if (parsed.ads.length) {
    await AdsCost.bulkWrite(
      parsed.ads.map((row) => ({
        updateOne: {
          filter: { adsKey: row.adsKey },
          update: { $set: { ...row, lastUploadId: upload._id } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  if (parsed.adjustments.length) {
    await Adjustment.bulkWrite(
      parsed.adjustments.map((row) => ({
        updateOne: {
          filter: { adjKey: row.adjKey },
          update: { $set: { ...row, lastUploadId: upload._id } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  }

  await rememberSkus(parsed.payments.map((row) => ({ sku: row.sku, productName: row.productName })));

  return {
    uploadId: String(upload._id),
    filename,
    payments: parsed.payments.length,
    ads: parsed.ads.length,
    adjustments: parsed.adjustments.length,
    months,
  };
}

export async function deleteUpload(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new Error("Invalid upload id");
  const upload = await Upload.findById(id);
  if (!upload) throw new Error("Upload not found");
  const uploadId = upload._id;
  await Promise.all([
    Order.deleteMany({ lastUploadId: uploadId }),
    PaymentLeg.deleteMany({ lastUploadId: uploadId }),
    AdsCost.deleteMany({ lastUploadId: uploadId }),
    Adjustment.deleteMany({ lastUploadId: uploadId }),
    Upload.deleteOne({ _id: uploadId }),
  ]);
  return { ok: true };
}
