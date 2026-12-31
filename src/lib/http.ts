export function jsonError(error: unknown, status = 500) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  const placeholder = /example\.mongodb\.net|placeholder/i.test(message);
  const dnsIssue = /ENOTFOUND|querySrv/i.test(message);
  const atlasAccess = /SSL|TLS|whitelist|IP|Authentication failed|MongoServerSelectionError|ECONNREFUSED/i.test(message);
  let errorText = message;
  if (placeholder) {
    errorText = `${message} Copy the connection string from Atlas → Connect → Drivers, then set MONGODB_URI in .env.local or Vercel.`;
  } else if (dnsIssue) {
    errorText = `${message} This is a DNS lookup failure, so Atlas Network Access is not the cause. Check that MONGODB_URI uses your real cluster host.`;
  } else if (atlasAccess) {
    errorText = `${message} If this is MongoDB Atlas, allow your IP (or 0.0.0.0/0 for Vercel) in Network Access.`;
  }
  return Response.json(
    { error: errorText },
    { status: placeholder || dnsIssue || atlasAccess || /MONGODB_URI/i.test(message) ? 503 : status },
  );
}

export function monthParams(request: Request) {
  const url = new URL(request.url);
  const month = url.searchParams.get("month");
  const basis = url.searchParams.get("basis") === "payment" ? "payment" : "order";
  return { month: month && month !== "all" ? month : null, basis } as const;
}
