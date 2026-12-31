import * as XLSX from "xlsx";
import { cleanText, dateKey, monthKey, toNumber } from "./numbers";

export type ParsedPaymentLeg = {
  legKey: string;
  subOrderNo: string;
  orderDate: string;
  orderMonth: string;
  dispatchDate: string;
  paymentDate: string;
  paymentMonth: string;
  productName: string;
  sku: string;
  catalogId: string;
  orderSource: string;
  liveStatus: string;
  gstPercent: number;
  listingPrice: number;
  quantity: number;
  transactionId: string;
  settlement: number;
  priceType: string;
  saleAmount: number;
  returnAmount: number;
  commission: number;
  shipping: number;
  returnShipping: number;
  tcs: number;
  tds: number;
  compensation: number;
  claims: number;
  recovery: number;
};

export type ParsedAds = {
  adsKey: string;
  deductionDuration: string;
  durationMonth: string;
  deductionDate: string;
  deductionMonth: string;
  campaignId: string;
  adCost: number;
  credits: number;
  gst: number;
  totalAdsCost: number;
};

export type ParsedAdjustment = {
  adjKey: string;
  kind: "referral" | "compensation";
  date: string;
  month: string;
  title: string;
  reason: string;
  amount: number;
};

export type ParsedPaymentFile = {
  payments: ParsedPaymentLeg[];
  ads: ParsedAds[];
  adjustments: ParsedAdjustment[];
};

function sheetRows(workbook: XLSX.WorkBook, name: string) {
  const sheet = workbook.Sheets[name];
  if (!sheet) return [] as unknown[][];
  return XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(sheet, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: false,
  });
}

function findHeaderIndex(rows: unknown[][], needle: string) {
  return rows.findIndex((row) =>
    row.some((cell) => cleanText(cell).toLowerCase() === needle.toLowerCase()),
  );
}

function headerMap(row: unknown[]) {
  const map = new Map<string, number>();
  row.forEach((cell, index) => {
    const key = cleanText(cell).toLowerCase();
    if (key && !map.has(key)) map.set(key, index);
  });
  return map;
}

function cell(row: unknown[], map: Map<string, number>, names: string[]) {
  for (const name of names) {
    const index = map.get(name.toLowerCase());
    if (index != null) return row[index];
  }
  return "";
}

function isDataRow(value: unknown) {
  const text = cleanText(value);
  if (!text) return false;
  if (/no data is available/i.test(text)) return false;
  return true;
}

function looksLikeFormulaRow(row: unknown[]) {
  const first = cleanText(row[0]);
  return !first || first.startsWith("(") || /^[A-Z]{1,3}$/.test(first);
}

export function parsePaymentWorkbook(buffer: Buffer): ParsedPaymentFile {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const payments = parseOrderPayments(workbook);
  const ads = parseAds(workbook);
  const adjustments = [...parseReferral(workbook), ...parseCompensation(workbook)];

  if (!payments.length && !ads.length && !adjustments.length) {
    throw new Error("No payment rows found. Upload the Meesho Payments to Date Excel file.");
  }

  return { payments, ads, adjustments };
}

function parseOrderPayments(workbook: XLSX.WorkBook): ParsedPaymentLeg[] {
  const sheetName =
    workbook.SheetNames.find((name) => /order payments/i.test(name)) || workbook.SheetNames[1];
  if (!sheetName) return [];
  const rows = sheetRows(workbook, sheetName);
  const headerIndex = findHeaderIndex(rows, "Sub Order No");
  if (headerIndex < 0) return [];
  const map = headerMap(rows[headerIndex]);
  const legs: ParsedPaymentLeg[] = [];

  for (const row of rows.slice(headerIndex + 1)) {
    if (looksLikeFormulaRow(row) && !cleanText(cell(row, map, ["Sub Order No"]))) continue;
    const subOrderNo = cleanText(cell(row, map, ["Sub Order No"]));
    if (!isDataRow(subOrderNo)) continue;

    const orderDate = dateKey(cell(row, map, ["Order Date"]));
    const paymentDate = dateKey(cell(row, map, ["Payment Date"]));
    const settlement = toNumber(cell(row, map, ["Final Settlement Amount"]));
    const liveStatus = cleanText(cell(row, map, ["Live Order Status"]));
    const transactionId = cleanText(cell(row, map, ["Transaction ID"]));
    const sku = cleanText(cell(row, map, ["Supplier SKU", "SKU"]));

    legs.push({
      legKey: [subOrderNo, paymentDate, transactionId, liveStatus, settlement, sku].join("|"),
      subOrderNo,
      orderDate,
      orderMonth: monthKey(orderDate),
      dispatchDate: dateKey(cell(row, map, ["Dispatch Date"])),
      paymentDate,
      paymentMonth: monthKey(paymentDate || orderDate),
      productName: cleanText(cell(row, map, ["Product Name"])),
      sku,
      catalogId: cleanText(cell(row, map, ["Catalog ID"])),
      orderSource: cleanText(cell(row, map, ["Order source"])),
      liveStatus,
      gstPercent: toNumber(cell(row, map, ["Product GST %"])),
      listingPrice: toNumber(cell(row, map, ["Listing Price (Incl. taxes)"])),
      quantity: toNumber(cell(row, map, ["Quantity"])) || 1,
      transactionId,
      settlement,
      priceType: cleanText(cell(row, map, ["Price Type"])),
      saleAmount: toNumber(cell(row, map, ["Total Sale Amount (Incl. Shipping & GST)"])),
      returnAmount: toNumber(cell(row, map, ["Total Sale Return Amount (Incl. Shipping & GST)"])),
      commission: toNumber(cell(row, map, ["Meesho Commission (Incl. GST)"])),
      shipping: toNumber(cell(row, map, ["Shipping Charge (Incl. GST)"])),
      returnShipping: toNumber(cell(row, map, ["Return Shipping Charge (Incl. GST)"])),
      tcs: toNumber(cell(row, map, ["TCS"])),
      tds: toNumber(cell(row, map, ["TDS"])),
      compensation: toNumber(cell(row, map, ["Compensation"])),
      claims: toNumber(cell(row, map, ["Claims"])),
      recovery: toNumber(cell(row, map, ["Recovery"])),
    });
  }

  return legs;
}

function parseAds(workbook: XLSX.WorkBook): ParsedAds[] {
  const sheetName = workbook.SheetNames.find((name) => /ads cost/i.test(name));
  if (!sheetName) return [];
  const rows = sheetRows(workbook, sheetName);
  const headerIndex = findHeaderIndex(rows, "Campaign ID");
  if (headerIndex < 0) return [];
  const map = headerMap(rows[headerIndex]);
  const ads: ParsedAds[] = [];

  for (const row of rows.slice(headerIndex + 1)) {
    const campaignId = cleanText(cell(row, map, ["Campaign ID"]));
    const duration = dateKey(cell(row, map, ["Deduction Duration"]));
    if (!isDataRow(campaignId) && !isDataRow(duration)) continue;
    if (/no data/i.test(cleanText(row[0]))) continue;
    const deductionDate = dateKey(cell(row, map, ["Deduction Date"]));
    const totalAdsCost = toNumber(cell(row, map, ["Total Ads Cost"]));
    ads.push({
      adsKey: [campaignId, duration, deductionDate, totalAdsCost].join("|"),
      deductionDuration: duration,
      durationMonth: monthKey(duration || deductionDate),
      deductionDate,
      deductionMonth: monthKey(deductionDate || duration),
      campaignId,
      adCost: toNumber(cell(row, map, ["Ad Cost"])),
      credits: toNumber(cell(row, map, ["Credits / Waivers / Discounts"])),
      gst: toNumber(cell(row, map, ["GST"])),
      totalAdsCost,
    });
  }

  return ads;
}

function parseReferral(workbook: XLSX.WorkBook): ParsedAdjustment[] {
  const sheetName = workbook.SheetNames.find((name) => /referral/i.test(name));
  if (!sheetName) return [];
  const rows = sheetRows(workbook, sheetName);
  const headerIndex = findHeaderIndex(rows, "Reward Id");
  if (headerIndex < 0) return [];
  const map = headerMap(rows[headerIndex]);
  const items: ParsedAdjustment[] = [];

  for (const row of rows.slice(headerIndex + 1)) {
    const rewardId = cleanText(cell(row, map, ["Reward Id"]));
    if (!isDataRow(rewardId)) continue;
    const date = dateKey(cell(row, map, ["Payment Date"]));
    const amount = toNumber(cell(row, map, ["Net Referral Amount"]));
    items.push({
      adjKey: `referral|${rewardId}|${date}|${amount}`,
      kind: "referral",
      date,
      month: monthKey(date),
      title: cleanText(cell(row, map, ["Store Name"])) || "Referral reward",
      reason: cleanText(cell(row, map, ["Reason"])),
      amount,
    });
  }
  return items;
}

function parseCompensation(workbook: XLSX.WorkBook): ParsedAdjustment[] {
  const sheetName = workbook.SheetNames.find((name) => /compensation/i.test(name));
  if (!sheetName) return [];
  const rows = sheetRows(workbook, sheetName);
  const headerIndex = findHeaderIndex(rows, "Program Name");
  if (headerIndex < 0) return [];
  const map = headerMap(rows[headerIndex]);
  const items: ParsedAdjustment[] = [];

  for (const row of rows.slice(headerIndex + 1)) {
    const program = cleanText(cell(row, map, ["Program Name"]));
    const date = dateKey(cell(row, map, ["Date"]));
    if (!isDataRow(program) && !isDataRow(date)) continue;
    if (/no data/i.test(cleanText(row[0]))) continue;
    const amount = toNumber(cell(row, map, ["Amount (inc GST) INR", "Amount"]));
    const reason = cleanText(cell(row, map, ["Reason"]));
    items.push({
      adjKey: `compensation|${date}|${program}|${reason}|${amount}`,
      kind: "compensation",
      date,
      month: monthKey(date),
      title: program || "Compensation / Recovery",
      reason,
      amount,
    });
  }
  return items;
}
