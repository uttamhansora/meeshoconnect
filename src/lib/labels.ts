import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { extractText } from "unpdf";

export const DEFAULT_REVIEW_TEXT =
  "Please share your review for this order. Your feedback helps us improve and helps other customers.";

export type LabelStampResult = {
  pdfBytes: Uint8Array;
  labels: { page: number; customerName: string; message: string; review: string }[];
};

function titleCaseName(value: string) {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((part) =>
      part
        .split(".")
        .map((chunk) => (chunk ? chunk[0].toUpperCase() + chunk.slice(1).toLowerCase() : ""))
        .join("."),
    )
    .join(" ");
}

export function extractCustomerName(pageText: string) {
  const lines = pageText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const addressIndex = lines.findIndex((line) => /^customer address$/i.test(line));
  if (addressIndex >= 0 && lines[addressIndex + 1]) {
    return titleCaseName(lines[addressIndex + 1]);
  }

  const billLine = lines.find((line) => /bill to\s*\/\s*ship to/i.test(line));
  if (billLine) {
    const next = lines[lines.indexOf(billLine) + 1] || "";
    const name = next.split(" - ")[0];
    if (name) return titleCaseName(name);
  }

  return "Customer";
}

export function thankYouMessage(customerName: string) {
  return `Thank You ${customerName} For Purchasing The Order.`;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

function drawBox(page: PDFPage, x: number, y: number, width: number, height: number) {
  page.drawRectangle({
    x,
    y,
    width,
    height,
    borderColor: rgb(0.12, 0.1, 0.08),
    borderWidth: 1.6,
    color: rgb(1, 1, 1),
  });
}

function drawCenteredLine(
  page: PDFPage,
  text: string,
  font: PDFFont,
  size: number,
  boxX: number,
  boxY: number,
  boxWidth: number,
  boxHeight: number,
) {
  let fontSize = size;
  while (fontSize > 10 && font.widthOfTextAtSize(text, fontSize) > boxWidth - 28) {
    fontSize -= 0.5;
  }
  const textWidth = font.widthOfTextAtSize(text, fontSize);
  page.drawText(text, {
    x: boxX + (boxWidth - textWidth) / 2,
    y: boxY + (boxHeight - fontSize) / 2 + 2,
    size: fontSize,
    font,
    color: rgb(0.12, 0.1, 0.08),
  });
}

export async function stampThankYouOnLabels(
  pdfBytes: Uint8Array,
  reviewText = DEFAULT_REVIEW_TEXT,
): Promise<LabelStampResult> {
  const sourceBytes = pdfBytes.slice();
  const extracted = await extractText(sourceBytes, { mergePages: false });
  const pageTexts = Array.isArray(extracted.text) ? extracted.text : [extracted.text];
  const pdfDoc = await PDFDocument.load(pdfBytes.slice());
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const labels: LabelStampResult["labels"] = [];
  const review = reviewText.replace(/\s+/g, " ").trim();

  pages.forEach((page, index) => {
    const customerName = extractCustomerName(pageTexts[index] || "");
    const message = thankYouMessage(customerName);
    const { width } = page.getSize();
    const marginX = 28;
    const boxWidth = width - marginX * 2;
    const thankYouHeight = 52;
    const reviewLines = review ? wrapText(review, regular, 11, boxWidth - 28) : [];
    const reviewHeight = review ? 28 + reviewLines.length * 14 : 0;
    const reviewY = 24;
    const thankYouY = review ? reviewY + reviewHeight + 10 : 24;

    drawBox(page, marginX, thankYouY, boxWidth, thankYouHeight);
    drawCenteredLine(page, message, bold, 15, marginX, thankYouY, boxWidth, thankYouHeight);

    if (review) {
      drawBox(page, marginX, reviewY, boxWidth, reviewHeight);

      const heading = "Review";
      const headingWidth = bold.widthOfTextAtSize(heading, 11);
      page.drawText(heading, {
        x: marginX + (boxWidth - headingWidth) / 2,
        y: reviewY + reviewHeight - 16,
        size: 11,
        font: bold,
        color: rgb(0.12, 0.1, 0.08),
      });

      reviewLines.forEach((line, lineIndex) => {
        const lineWidth = regular.widthOfTextAtSize(line, 11);
        page.drawText(line, {
          x: marginX + (boxWidth - lineWidth) / 2,
          y: reviewY + reviewHeight - 32 - lineIndex * 14,
          size: 11,
          font: regular,
          color: rgb(0.12, 0.1, 0.08),
        });
      });
    }

    labels.push({ page: index + 1, customerName, message, review });
  });

  return {
    pdfBytes: await pdfDoc.save(),
    labels,
  };
}
