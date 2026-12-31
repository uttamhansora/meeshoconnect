import { requireApiAuth } from "@/lib/auth";
import { connectDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/http";
import { deleteUpload } from "@/lib/ingest";
import { Upload } from "@/lib/models";

export async function GET(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const uploads = await Upload.find().sort({ createdAt: -1 }).lean();
    return Response.json({ uploads });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  const denied = requireApiAuth(request);
  if (denied) return denied;
  try {
    await connectDb();
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return Response.json({ error: "Upload id is required" }, { status: 400 });
    await deleteUpload(id);
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
