import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "mc_session";
const SESSION_DAYS = 7;

type SessionPayload = {
  u: string;
  exp: number;
};

function authSecret() {
  return process.env.AUTH_SECRET || "meeshoconnect-dev-secret-change-me";
}

function expectedUsername() {
  return process.env.AUTH_USERNAME || "admin";
}

function expectedPassword() {
  return process.env.AUTH_PASSWORD || "Meesho@2026";
}

function sign(value: string) {
  return createHmac("sha256", authSecret()).update(value).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function credentialsMatch(username: string, password: string) {
  return safeEqual(username, expectedUsername()) && safeEqual(password, expectedPassword());
}

export function createSessionToken(username: string) {
  const payload: SessionPayload = {
    u: username,
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function readSessionToken(token?: string | null) {
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature || !safeEqual(signature, sign(encoded))) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!payload?.u || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export function getCookieValue(cookieHeader: string | null, name: string) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((part) => part.trim());
  const match = parts.find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function isAuthenticatedRequest(request: Request) {
  const token = getCookieValue(request.headers.get("cookie"), SESSION_COOKIE);
  return Boolean(readSessionToken(token));
}

export function requireApiAuth(request: Request) {
  if (isAuthenticatedRequest(request)) return null;
  return Response.json({ error: "Please login to continue." }, { status: 401 });
}
