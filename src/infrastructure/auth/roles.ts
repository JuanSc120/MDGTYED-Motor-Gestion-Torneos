import type { UserRole } from "@/domain/entities/types";

export type AppRole = "ADMIN" | "USER";

export function normalizeAppRole(raw?: string | null): AppRole {
  if (!raw) return "USER";
  const upper = raw.trim().toUpperCase();
  if (upper === "ADMIN") return "ADMIN";
  return "USER";
}

export function toDomainRole(effectiveRole?: string | null): UserRole {
  if (!effectiveRole) return "SPECTATOR";
  const upper = effectiveRole.trim().toUpperCase();
  if (upper === "ADMIN" || upper === "OWNER" || upper === "ORGANIZER") {
    return "ORGANIZER";
  }
  if (upper === "SCOREKEEPER" || upper === "REFEREE") {
    return "REFEREE";
  }
  return "SPECTATOR";
}

export function isAdminAppRole(role?: string | null): boolean {
  return normalizeAppRole(role) === "ADMIN";
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}
