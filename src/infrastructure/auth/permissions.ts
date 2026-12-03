import type { AppRole } from "./roles";
import type { SessionPayload } from "./session";

export type EffectiveTournamentRole = "ADMIN" | "OWNER" | "SCOREKEEPER" | "SPECTATOR";

export interface TournamentStaffEntry {
  userId: string;
  role: string;
}

export interface TournamentPermissions {
  canManageTournament: boolean;
  canOperateMatches: boolean;
  canAccessAdminPanel: boolean;
  canCreateTournament: boolean;
}

export function isValidAppRole(value: unknown): value is AppRole {
  return value === "ADMIN" || value === "USER";
}

export function getEffectiveTournamentRole(
  session: SessionPayload | null,
  tournament: { ownerId: string },
  staffList: ReadonlyArray<TournamentStaffEntry> = []
): EffectiveTournamentRole {
  if (!session) {
    return "SPECTATOR";
  }
  if (session.role === "ADMIN") {
    return "ADMIN";
  }
  if (tournament.ownerId === session.userId) {
    return "OWNER";
  }
  const isAssignedStaff = staffList.some(
    (entry) => entry.userId === session.userId && entry.role === "SCOREKEEPER"
  );
  if (isAssignedStaff) {
    return "SCOREKEEPER";
  }
  return "SPECTATOR";
}

export function getTournamentPermissions(
  effectiveRole: EffectiveTournamentRole,
  session: SessionPayload | null = null
): TournamentPermissions {
  const canManageTournament = effectiveRole === "ADMIN" || effectiveRole === "OWNER";
  const canOperateMatches =
    canManageTournament || effectiveRole === "SCOREKEEPER";
  const canAccessAdminPanel = session?.role === "ADMIN";
  const canCreateTournament = Boolean(
    session && (session.role === "ADMIN" || session.role === "USER")
  );

  return {
    canManageTournament,
    canOperateMatches,
    canAccessAdminPanel,
    canCreateTournament,
  };
}
