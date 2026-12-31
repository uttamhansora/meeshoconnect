import Papa from "papaparse";
import { cleanText, dateKey, monthKey, toNumber } from "./numbers";

export type ParsedOrder = {
  subOrderNo: string;
  catalogId: string;
  orderDate: string;
  orderMonth: string;
  status: string;
  orderSource: string;
  customerState: string;
  productName: string;
  sku: string;
  size: string;
  quantity: number;
  listedPrice: number;
  discountedPrice: number;
  packetId: string;
};

function pick(row: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    if (row[key] != null && String(row[key]).trim() !== "") return row[key];
  }
  const normalized = Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]/g, ""), v]),
  );
  for (const key of keys) {
    const found = normalized[key.toLowerCase().replace(/[^a-z0-9]/g, "")];
    if (found != null && String(found).trim() !== "") return found;
  }
  return "";
}

export function parseOrdersCsv(text: string): ParsedOrder[] {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length && !parsed.data.length) {
    throw new Error(parsed.errors[0]?.message || "Could not read the order CSV.");
  }

  const orders: ParsedOrder[] = [];
  for (const row of parsed.data) {
    const subOrderNo = cleanText(pick(row, ["Sub Order No", "SubOrder No", "Sub Order Number"]));
    if (!subOrderNo) continue;
    const orderDate = dateKey(pick(row, ["Order Date"]));
    orders.push({
      subOrderNo,
      catalogId: cleanText(pick(row, ["Catalog ID", "Catalog Id"])),
      orderDate,
      orderMonth: monthKey(orderDate),
      status: cleanText(pick(row, ["Reason for Credit Entry", "Order Status", "Live Order Status"])).toUpperCase(),
      orderSource: cleanText(pick(row, ["Order source", "Order Source"])),
      customerState: cleanText(pick(row, ["Customer State"])),
      productName: cleanText(pick(row, ["Product Name"])),
      sku: cleanText(pick(row, ["SKU", "Supplier SKU"])),
      size: cleanText(pick(row, ["Size"])),
      quantity: toNumber(pick(row, ["Quantity"])) || 1,
      listedPrice: toNumber(pick(row, ["Supplier Listed Price (Incl. GST + Commission)", "Listing Price (Incl. taxes)"])),
      discountedPrice: toNumber(
        pick(row, ["Supplier Discounted Price (Incl GST and Commision)", "Supplier Discounted Price (Incl GST and Commission)"]),
      ),
      packetId: cleanText(pick(row, ["Packet Id", "Packet ID"])),
    });
  }

  if (!orders.length) {
    throw new Error("No orders found. Upload the Meesho Orders CSV with a Sub Order No column.");
  }

  return orders;
}

export function collapseOrders(rows: ParsedOrder[]) {
  const map = new Map<string, ParsedOrder & { statusHistory: { status: string; date: string }[] }>();
  for (const row of rows) {
    const current = map.get(row.subOrderNo);
    if (!current) {
      map.set(row.subOrderNo, {
        ...row,
        statusHistory: [{ status: row.status, date: row.orderDate }],
      });
      continue;
    }
    current.statusHistory.push({ status: row.status, date: row.orderDate });
    if ((row.orderDate || "") >= (current.orderDate || "")) {
      map.set(row.subOrderNo, {
        ...row,
        orderDate: current.orderDate || row.orderDate,
        orderMonth: current.orderMonth || row.orderMonth,
        statusHistory: current.statusHistory,
      });
    }
  }
  return [...map.values()];
}
