import { requireApiAuth } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { DEFAULT_REVIEW_TEXT, stampThankYouOnLabels } from "@/lib/labels";

export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "Upload a Meesho label PDF." }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return Response.json({ error: "Only PDF label files are supported." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const reviewText = String(form.get("review") || DEFAULT_REVIEW_TEXT);
    const result = await stampThankYouOnLabels(bytes, reviewText);
    const download = form.get("download") === "1";

    if (download) {
      const filename = file.name.replace(/\.pdf$/i, "") + "_thank-you.pdf";
      return new Response(Buffer.from(result.pdfBytes), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "X-Label-Count": String(result.labels.length),
        },
      });
    }

    return Response.json({
      labels: result.labels,
      pdfBase64: Buffer.from(result.pdfBytes).toString("base64"),
    });
  } catch (error) {
    return jsonError(error, 400);
  }
}
