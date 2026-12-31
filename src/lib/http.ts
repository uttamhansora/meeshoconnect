export function jsonError(error: unknown, status = 500) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  const dbIssue = /MONGODB_URI|ECONNREFUSED|querySrv|SSL|TLS|whitelist|Authentication failed|MongoServerSelectionError/i.test(
    message,
  );
  return Response.json(
    {
      error: dbIssue
        ? `${message} If this is MongoDB Atlas, allow your IP (or 0.0.0.0/0 for Vercel) in Network Access.`
        : message,
    },
    { status: dbIssue ? 503 : status },
  );
}

export function monthParams(request: Request) {
  const url = new URL(request.url);
  const month = url.searchParams.get("month");
  const basis = url.searchParams.get("basis") === "payment" ? "payment" : "order";
  return { month: month && month !== "all" ? month : null, basis } as const;
}
