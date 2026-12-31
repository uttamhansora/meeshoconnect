import mongoose, { Schema } from "mongoose";

const StatusHistorySchema = new Schema(
  {
    status: String,
    date: String,
  },
  { _id: false },
);

const UploadSchema = new Schema(
  {
    type: { type: String, enum: ["orders", "payments"], required: true },
    filename: { type: String, required: true },
    rowCount: { type: Number, default: 0 },
    months: { type: [String], default: [] },
    notes: String,
  },
  { timestamps: true },
);

const OrderSchema = new Schema(
  {
    subOrderNo: { type: String, required: true, unique: true, index: true },
    catalogId: String,
    orderDate: { type: String, index: true },
    orderMonth: { type: String, index: true },
    status: { type: String, index: true },
    statusHistory: { type: [StatusHistorySchema], default: [] },
    orderSource: String,
    customerState: String,
    productName: String,
    sku: { type: String, index: true },
    size: String,
    quantity: { type: Number, default: 1 },
    listedPrice: { type: Number, default: 0 },
    discountedPrice: { type: Number, default: 0 },
    packetId: String,
    lastUploadId: { type: Schema.Types.ObjectId, index: true },
  },
  { timestamps: true },
);

const PaymentLegSchema = new Schema(
  {
    legKey: { type: String, required: true, unique: true, index: true },
    subOrderNo: { type: String, required: true, index: true },
    orderDate: String,
    orderMonth: { type: String, index: true },
    dispatchDate: String,
    paymentDate: String,
    paymentMonth: { type: String, index: true },
    productName: String,
    sku: { type: String, index: true },
    catalogId: String,
    orderSource: String,
    liveStatus: { type: String, index: true },
    gstPercent: Number,
    listingPrice: Number,
    quantity: { type: Number, default: 1 },
    transactionId: String,
    settlement: { type: Number, default: 0 },
    priceType: String,
    saleAmount: { type: Number, default: 0 },
    returnAmount: { type: Number, default: 0 },
    commission: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    returnShipping: { type: Number, default: 0 },
    tcs: { type: Number, default: 0 },
    tds: { type: Number, default: 0 },
    compensation: { type: Number, default: 0 },
    claims: { type: Number, default: 0 },
    recovery: { type: Number, default: 0 },
    lastUploadId: { type: Schema.Types.ObjectId, index: true },
  },
  { timestamps: true },
);

const AdsCostSchema = new Schema(
  {
    adsKey: { type: String, required: true, unique: true, index: true },
    deductionDuration: String,
    durationMonth: { type: String, index: true },
    deductionDate: String,
    deductionMonth: { type: String, index: true },
    campaignId: String,
    adCost: { type: Number, default: 0 },
    credits: { type: Number, default: 0 },
    gst: { type: Number, default: 0 },
    totalAdsCost: { type: Number, default: 0 },
    lastUploadId: { type: Schema.Types.ObjectId, index: true },
  },
  { timestamps: true },
);

const AdjustmentSchema = new Schema(
  {
    adjKey: { type: String, required: true, unique: true, index: true },
    kind: { type: String, enum: ["referral", "compensation"], required: true },
    date: String,
    month: { type: String, index: true },
    title: String,
    reason: String,
    amount: { type: Number, default: 0 },
    lastUploadId: { type: Schema.Types.ObjectId, index: true },
  },
  { timestamps: true },
);

const SkuCostSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, index: true },
    productName: String,
    costPrice: { type: Number, default: 0 },
    packagingCost: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const SettingsSchema = new Schema(
  {
    key: { type: String, default: "default", unique: true },
    defaultPackagingCost: { type: Number, default: 0 },
    returnStockLossPct: { type: Number, default: 0 },
    rtoStockLossPct: { type: Number, default: 0 },
  },
  { timestamps: true },
);

function getModel(name: string, schema: Schema) {
  return mongoose.models[name] || mongoose.model(name, schema);
}

export const Upload = getModel("Upload", UploadSchema);
export const Order = getModel("Order", OrderSchema);
export const PaymentLeg = getModel("PaymentLeg", PaymentLegSchema);
export const AdsCost = getModel("AdsCost", AdsCostSchema);
export const Adjustment = getModel("Adjustment", AdjustmentSchema);
export const SkuCost = getModel("SkuCost", SkuCostSchema);
export const Settings = getModel("Settings", SettingsSchema);

export async function getSettings() {
  const existing = await Settings.findOne({ key: "default" }).lean();
  if (existing) return existing as {
    defaultPackagingCost: number;
    returnStockLossPct: number;
    rtoStockLossPct: number;
  };
  const created = await Settings.create({ key: "default" });
  return created.toObject() as {
    defaultPackagingCost: number;
    returnStockLossPct: number;
    rtoStockLossPct: number;
  };
}
