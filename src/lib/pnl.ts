import {
  Adjustment,
  AdsCost,
  Order,
  PaymentLeg,
  SkuCost,
  getSettings,
} from "./models";
import { round2 } from "./numbers";

export type MonthBasis = "order" | "payment";

export type OrderPnlRow = {
  subOrderNo: string;
  orderDate: string;
  paymentDate: string;
  month: string;
  sku: string;
  productName: string;
  quantity: number;
  orderStatus: string;
  paymentStatus: string;
  customerState: string;
  listedPrice: number;
  settlement: number;
  saleAmount: number;
  returnAmount: number;
  shipping: number;
  returnShipping: number;
  tcs: number;
  tds: number;
  costPrice: number;
  packagingCost: number;
  cogs: number;
  profit: number;
  marginPct: number;
  paid: boolean;
  costMissing: boolean;
  result: "profit" | "loss" | "pending" | "breakeven";
};

export type ProductPnlRow = {
  sku: string;
  productName: string;
  orders: number;
  paidOrders: number;
  delivered: number;
  returns: number;
  rto: number;
  cancelled: number;
  quantitySold: number;
  settlement: number;
  cogs: number;
  packaging: number;
  profit: number;
  marginPct: number;
  returnRate: number;
  avgSettlement: number;
  costPrice: number;
  costMissing: boolean;
  result: "profit" | "loss" | "breakeven";
};

function statusText(value: string) {
  return (value || "").toLowerCase();
}

function isReturnLike(status: string) {
  const s = statusText(status);
  return s.includes("return") || s.includes("exchange");
}

function isRto(status: string) {
  return statusText(status).includes("rto");
}

function isCancel(status: string) {
  return statusText(status).includes("cancel");
}

function isLost(status: string) {
  return statusText(status).includes("lost");
}

function isDelivered(status: string) {
  return statusText(status).includes("deliver");
}

function stockFactor(status: string, settlement: number, returnPct: number, rtoPct: number) {
  if (isCancel(status) && settlement <= 0) return 0;
  if (isReturnLike(status)) return returnPct / 100;
  if (isRto(status)) return rtoPct / 100;
  if (isLost(status)) return 1;
  if (isDelivered(status) || settlement > 0) return 1;
  return 0;
}

function packagingApplies(status: string, paid: boolean) {
  if (!paid && !status) return false;
  if (isCancel(status) && !paid) return false;
  const s = statusText(status);
  if (s.includes("ready") || s === "pending") return false;
  return paid || isDelivered(status) || isReturnLike(status) || isRto(status) || isLost(status) || s.includes("ship");
}

function resultOf(profit: number, paid: boolean): OrderPnlRow["result"] {
  if (!paid) return "pending";
  if (profit > 0.009) return "profit";
  if (profit < -0.009) return "loss";
  return "breakeven";
}

export async function listMonths() {
  const [orderMonths, paymentMonths, adsMonths] = await Promise.all([
    Order.distinct("orderMonth"),
    PaymentLeg.distinct("orderMonth"),
    AdsCost.distinct("durationMonth"),
  ]);
  const paymentPayMonths = await PaymentLeg.distinct("paymentMonth");
  return [...new Set([...orderMonths, ...paymentMonths, ...paymentPayMonths, ...adsMonths].filter(Boolean))].sort();
}

export async function buildPnl(month?: string | null, basis: MonthBasis = "order") {
  const settings = await getSettings();
  const [orders, legs, ads, adjustments, costs] = await Promise.all([
    Order.find().lean(),
    PaymentLeg.find().lean(),
    AdsCost.find().lean(),
    Adjustment.find().lean(),
    SkuCost.find().lean(),
  ]);

  const costMap = new Map(costs.map((item) => [item.sku, item]));
  const orderMap = new Map(orders.map((item) => [item.subOrderNo, item]));

  const grouped = new Map<string, typeof legs>();
  for (const leg of legs) {
    const list = grouped.get(leg.subOrderNo) || [];
    list.push(leg);
    grouped.set(leg.subOrderNo, list);
  }

  const rows: OrderPnlRow[] = [];
  const seen = new Set<string>();

  for (const [subOrderNo, group] of grouped) {
    const order = orderMap.get(subOrderNo);
    const first = group[0];
    const settlement = round2(group.reduce((sum, leg) => sum + (leg.settlement || 0), 0));
    const paymentStatus = group.map((leg) => leg.liveStatus).filter(Boolean).at(-1) || "";
    const orderStatus = order?.status || paymentStatus;
    const sku = order?.sku || first.sku || "UNKNOWN";
    const quantity = order?.quantity || first.quantity || 1;
    const cost = costMap.get(sku);
    const costPrice = cost?.costPrice || 0;
    const packagingUnit = cost?.packagingCost || settings.defaultPackagingCost || 0;
    const factor = stockFactor(paymentStatus || orderStatus, settlement, settings.returnStockLossPct, settings.rtoStockLossPct);
    const cogs = round2(costPrice * quantity * factor);
    const packagingCost = packagingApplies(paymentStatus || orderStatus, true) ? round2(packagingUnit * quantity) : 0;
    const profit = round2(settlement - cogs - packagingCost);
    const monthValue = basis === "payment" ? first.paymentMonth || first.orderMonth : first.orderMonth || order?.orderMonth || "";
    const paid = true;

    rows.push({
      subOrderNo,
      orderDate: order?.orderDate || first.orderDate || "",
      paymentDate: group.map((leg) => leg.paymentDate).filter(Boolean).sort().at(-1) || "",
      month: monthValue || "",
      sku,
      productName: order?.productName || first.productName || sku,
      quantity,
      orderStatus,
      paymentStatus,
      customerState: order?.customerState || "",
      listedPrice: order?.discountedPrice || first.listingPrice || 0,
      settlement,
      saleAmount: round2(group.reduce((sum, leg) => sum + (leg.saleAmount || 0), 0)),
      returnAmount: round2(group.reduce((sum, leg) => sum + (leg.returnAmount || 0), 0)),
      shipping: round2(group.reduce((sum, leg) => sum + (leg.shipping || 0), 0)),
      returnShipping: round2(group.reduce((sum, leg) => sum + (leg.returnShipping || 0), 0)),
      tcs: round2(group.reduce((sum, leg) => sum + (leg.tcs || 0), 0)),
      tds: round2(group.reduce((sum, leg) => sum + (leg.tds || 0), 0)),
      costPrice,
      packagingCost,
      cogs,
      profit,
      marginPct: settlement ? round2((profit / Math.abs(settlement)) * 100) : 0,
      paid,
      costMissing: !cost || !cost.costPrice,
      result: resultOf(profit, paid),
    });
    seen.add(subOrderNo);
  }

  for (const order of orders) {
    if (seen.has(order.subOrderNo)) continue;
    const sku = order.sku || "UNKNOWN";
    const cost = costMap.get(sku);
    const monthValue = order.orderMonth || "";
    rows.push({
      subOrderNo: order.subOrderNo,
      orderDate: order.orderDate || "",
      paymentDate: "",
      month: monthValue,
      sku,
      productName: order.productName || sku,
      quantity: order.quantity || 1,
      orderStatus: order.status || "",
      paymentStatus: "",
      customerState: order.customerState || "",
      listedPrice: order.discountedPrice || order.listedPrice || 0,
      settlement: 0,
      saleAmount: 0,
      returnAmount: 0,
      shipping: 0,
      returnShipping: 0,
      tcs: 0,
      tds: 0,
      costPrice: cost?.costPrice || 0,
      packagingCost: 0,
      cogs: 0,
      profit: 0,
      marginPct: 0,
      paid: false,
      costMissing: !cost || !cost.costPrice,
      result: "pending",
    });
  }

  const filtered = month ? rows.filter((row) => row.month === month) : rows;
  const paidRows = filtered.filter((row) => row.paid);

  const adsFiltered = ads.filter((item) => {
    if (!month) return true;
    return basis === "payment" ? item.deductionMonth === month : item.durationMonth === month;
  });
  const adjFiltered = adjustments.filter((item) => !month || item.month === month);

  const adsTotal = round2(adsFiltered.reduce((sum, item) => sum + (item.totalAdsCost || 0), 0));
  const referralTotal = round2(
    adjFiltered.filter((item) => item.kind === "referral").reduce((sum, item) => sum + (item.amount || 0), 0),
  );
  const compensationTotal = round2(
    adjFiltered.filter((item) => item.kind === "compensation").reduce((sum, item) => sum + (item.amount || 0), 0),
  );

  const settlement = round2(paidRows.reduce((sum, row) => sum + row.settlement, 0));
  const cogs = round2(paidRows.reduce((sum, row) => sum + row.cogs, 0));
  const packaging = round2(paidRows.reduce((sum, row) => sum + row.packagingCost, 0));
  const orderProfit = round2(paidRows.reduce((sum, row) => sum + row.profit, 0));
  const netProfit = round2(orderProfit + adsTotal + referralTotal + compensationTotal);

  const products = summarizeProducts(paidRows);
  const pending = filtered.filter((row) => !row.paid);
  const pendingDelivered = pending.filter((row) => isDelivered(row.orderStatus));

  const statusCounts: Record<string, number> = {};
  for (const row of filtered) {
    const key = row.paymentStatus || row.orderStatus || "Unknown";
    statusCounts[key] = (statusCounts[key] || 0) + 1;
  }

  const monthlyMap = new Map<string, { month: string; settlement: number; profit: number; orders: number }>();
  for (const row of rows.filter((item) => item.paid)) {
    const key = row.month || "Unknown";
    const current = monthlyMap.get(key) || { month: key, settlement: 0, profit: 0, orders: 0 };
    current.settlement += row.settlement;
    current.profit += row.profit;
    current.orders += 1;
    monthlyMap.set(key, current);
  }
  const adsByMonth = new Map<string, number>();
  for (const item of ads) {
    const key = basis === "payment" ? item.deductionMonth : item.durationMonth;
    if (!key) continue;
    adsByMonth.set(key, (adsByMonth.get(key) || 0) + (item.totalAdsCost || 0));
  }
  const extrasByMonth = new Map<string, number>();
  for (const item of adjustments) {
    if (!item.month) continue;
    extrasByMonth.set(item.month, (extrasByMonth.get(item.month) || 0) + (item.amount || 0));
  }
  const monthly = [...monthlyMap.values()]
    .map((item) => ({
      ...item,
      settlement: round2(item.settlement),
      ads: round2(adsByMonth.get(item.month) || 0),
      extras: round2(extrasByMonth.get(item.month) || 0),
      profit: round2(item.profit + (adsByMonth.get(item.month) || 0) + (extrasByMonth.get(item.month) || 0)),
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const states: Record<string, { state: string; orders: number; settlement: number; profit: number }> = {};
  for (const row of paidRows) {
    const key = row.customerState || "Unknown";
    const current = states[key] || { state: key, orders: 0, settlement: 0, profit: 0 };
    current.orders += 1;
    current.settlement += row.settlement;
    current.profit += row.profit;
    states[key] = current;
  }

  return {
    month: month || "all",
    basis,
    settings,
    kpis: {
      orders: filtered.length,
      paidOrders: paidRows.length,
      pendingOrders: pending.length,
      pendingDelivered: pendingDelivered.length,
      pendingValue: round2(pendingDelivered.reduce((sum, row) => sum + row.listedPrice, 0)),
      settlement,
      saleAmount: round2(paidRows.reduce((sum, row) => sum + row.saleAmount, 0)),
      returnAmount: round2(paidRows.reduce((sum, row) => sum + row.returnAmount, 0)),
      shipping: round2(paidRows.reduce((sum, row) => sum + row.shipping, 0)),
      returnShipping: round2(paidRows.reduce((sum, row) => sum + row.returnShipping, 0)),
      tcs: round2(paidRows.reduce((sum, row) => sum + row.tcs, 0)),
      tds: round2(paidRows.reduce((sum, row) => sum + row.tds, 0)),
      cogs,
      packaging,
      ads: adsTotal,
      referral: referralTotal,
      compensation: compensationTotal,
      orderProfit,
      netProfit,
      profitOrders: paidRows.filter((row) => row.result === "profit").length,
      lossOrders: paidRows.filter((row) => row.result === "loss").length,
      profitProducts: products.filter((row) => row.result === "profit").length,
      lossProducts: products.filter((row) => row.result === "loss").length,
      missingCostSkus: products.filter((row) => row.costMissing).length,
      returnRate: paidRows.length
        ? round2((paidRows.filter((row) => isReturnLike(row.paymentStatus) || isRto(row.paymentStatus)).length / paidRows.length) * 100)
        : 0,
    },
    products,
    orders: filtered.sort((a, b) => (b.orderDate || "").localeCompare(a.orderDate || "")),
    pending: pending.sort((a, b) => (b.orderDate || "").localeCompare(a.orderDate || "")),
    monthly,
    statusCounts,
    states: Object.values(states)
      .map((item) => ({ ...item, settlement: round2(item.settlement), profit: round2(item.profit) }))
      .sort((a, b) => b.settlement - a.settlement),
    ads: adsFiltered,
    adjustments: adjFiltered,
    topProfit: products.filter((row) => row.profit > 0).slice(0, 5),
    topLoss: [...products].filter((row) => row.profit < 0).sort((a, b) => a.profit - b.profit).slice(0, 5),
  };
}

function summarizeProducts(rows: OrderPnlRow[]): ProductPnlRow[] {
  const map = new Map<string, ProductPnlRow>();
  for (const row of rows) {
    const current =
      map.get(row.sku) ||
      ({
        sku: row.sku,
        productName: row.productName,
        orders: 0,
        paidOrders: 0,
        delivered: 0,
        returns: 0,
        rto: 0,
        cancelled: 0,
        quantitySold: 0,
        settlement: 0,
        cogs: 0,
        packaging: 0,
        profit: 0,
        marginPct: 0,
        returnRate: 0,
        avgSettlement: 0,
        costPrice: row.costPrice,
        costMissing: row.costMissing,
        result: "breakeven",
      } satisfies ProductPnlRow);

    current.orders += 1;
    current.paidOrders += 1;
    current.settlement += row.settlement;
    current.cogs += row.cogs;
    current.packaging += row.packagingCost;
    current.profit += row.profit;
    current.costMissing = current.costMissing || row.costMissing;
    current.costPrice = row.costPrice || current.costPrice;
    if (isDelivered(row.paymentStatus) || row.settlement > 0) {
      current.delivered += 1;
      current.quantitySold += row.quantity;
    }
    if (isReturnLike(row.paymentStatus)) current.returns += 1;
    if (isRto(row.paymentStatus)) current.rto += 1;
    if (isCancel(row.paymentStatus)) current.cancelled += 1;
    map.set(row.sku, current);
  }

  return [...map.values()]
    .map((item) => {
      const profit = round2(item.profit);
      return {
        ...item,
        settlement: round2(item.settlement),
        cogs: round2(item.cogs),
        packaging: round2(item.packaging),
        profit,
        marginPct: item.settlement ? round2((profit / Math.abs(item.settlement)) * 100) : 0,
        returnRate: item.orders ? round2(((item.returns + item.rto) / item.orders) * 100) : 0,
        avgSettlement: item.orders ? round2(item.settlement / item.orders) : 0,
        result: profit > 0.009 ? "profit" : profit < -0.009 ? "loss" : "breakeven",
      } satisfies ProductPnlRow;
    })
    .sort((a, b) => b.profit - a.profit);
}
