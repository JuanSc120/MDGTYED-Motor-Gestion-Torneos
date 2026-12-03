import type { UserRole } from "@/domain/entities/types";

export type AppRole = "ORGANIZER" | "SCOREKEEPER" | "SPECTATOR";

export function normalizeAppRole(raw?: string | null): AppRole {
  if (!raw) return "SPECTATOR";
  const upper = raw.trim().toUpperCase();
  if (upper === "ORGANIZER") return "ORGANIZER";
  if (upper === "SCOREKEEPER" || upper === "REFEREE") return "SCOREKEEPER";
  return "SPECTATOR";
}

export function toDomainRole(role?: string | null): UserRole {
  const normalized = normalizeAppRole(role);
  if (normalized === "ORGANIZER") return "ORGANIZER";
  if (normalized === "SCOREKEEPER") return "REFEREE";
  return "SPECTATOR";
}

export function isOperatorAppRole(role?: string | null): boolean {
  const normalized = normalizeAppRole(role);
  return normalized === "ORGANIZER" || normalized === "SCOREKEEPER";
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}
