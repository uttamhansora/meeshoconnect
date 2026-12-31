import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/http";
import { ingestOrdersCsv } from "@/lib/ingest";

export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const form = await request.formData();
    const files = form.getAll("files").filter((item): item is File => item instanceof File);
    if (!files.length) return Response.json({ error: "Select at least one order CSV file." }, { status: 400 });

    const results = [];
    for (const file of files) {
      const text = await file.text();
      results.push(await ingestOrdersCsv(file.name, text));
    }
    return Response.json({ ok: true, results });
  } catch (error) {
    return jsonError(error, 400);
  }
}
