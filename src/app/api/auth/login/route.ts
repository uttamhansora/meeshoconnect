import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  createSessionToken,
  credentialsMatch,
  sessionCookieOptions,
} from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    username?: string;
    password?: string;
  };
  const username = String(body.username || "").trim();
  const password = String(body.password || "");

  if (!username || !password) {
    return Response.json({ error: "Enter username and password." }, { status: 400 });
  }

  if (!credentialsMatch(username, password)) {
    return Response.json({ error: "Invalid username or password." }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(username), sessionCookieOptions());
  return Response.json({ ok: true, username });
}
