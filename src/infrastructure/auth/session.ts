import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { AppRole, normalizeAppRole } from "./roles";

export const SESSION_COOKIE_NAME = "mdgtyed_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 horas

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: AppRole;
  twoFactorVerified: boolean;
}

function getJwtSecretBytes(): Uint8Array {
  const secret =
    process.env.JWT_SECRET?.trim() ||
    "mdgtyed_dev_fallback_secret_change_in_env_9a477baa3b4e56c8";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    twoFactorVerified: payload.twoFactorVerified,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    const userId = typeof payload.userId === "string" ? payload.userId : payload.sub;
    const email = typeof payload.email === "string" ? payload.email : "";
    const name = typeof payload.name === "string" ? payload.name : "";
    if (!userId || !email) return null;

    return {
      userId,
      email,
      name: name || email,
      role: normalizeAppRole(typeof payload.role === "string" ? payload.role : "SPECTATOR"),
      twoFactorVerified: Boolean(payload.twoFactorVerified),
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

function parseCookieHeader(header: string | null, name: string): string | null {
  if (!header) return null;
  const parts = header.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getSessionFromRequest(
  request?: NextRequest | Request
): Promise<SessionPayload | null> {
  if (request) {
    if ("cookies" in request && typeof request.cookies?.get === "function") {
      const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      if (!token) return null;
      return verifySessionToken(token);
    }
    const raw = parseCookieHeader(request.headers.get("cookie"), SESSION_COOKIE_NAME);
    if (!raw) return null;
    return verifySessionToken(raw);
  }

  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}
