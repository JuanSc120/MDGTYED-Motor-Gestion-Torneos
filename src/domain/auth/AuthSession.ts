import type { UserRole } from "@/domain/entities/types";

export interface AuthSession {
  token: string;
  userId: string;
  role: UserRole;
  twoFactorVerified: boolean;
  expiresAt: string;
  userName?: string;
  userEmail?: string;
}

export function isSessionExpired(session: AuthSession, nowMs = Date.now()): boolean {
  const expiresMs = new Date(session.expiresAt).getTime();
  return !Number.isFinite(expiresMs) || nowMs >= expiresMs;
}
