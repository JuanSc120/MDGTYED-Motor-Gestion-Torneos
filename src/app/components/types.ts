import type {
  ScoringStrategyKey,
  SportModality,
  TournamentFormat,
  UserRole,
} from "@/domain/entities/types";
import type {
  PlayerStatistics,
  TeamStatistics,
} from "@/domain/strategy/statistics/IStatisticsStrategy";
import type { StandingEntry } from "@/domain/strategy/tiebreak/ITieBreakStrategy";
import type { AuditLogEntry } from "@/infrastructure/repositories/InMemoryAuditRepository";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";

export interface TournamentSummary {
  id: string;
  name: string;
  modality: SportModality;
  format: TournamentFormat;
  status: SerializedTournament["state"];
  isPublished: boolean;
}

export interface EngineViewPayload {
  tournaments: TournamentSummary[];
  selected: SerializedTournament | null;
  accessRestricted?: boolean;
  standings: StandingEntry[];
  teamStats: TeamStatistics[];
  playerStats: PlayerStatistics[];
  auditLog: AuditLogEntry[];
}

export interface EngineActionPayload {
  action: string;
  role: UserRole;
  actor: string;
  tournamentId?: string;
  [key: string]: unknown;
}

export const MODALITY_LABELS: Record<SportModality, string> = {
  FOOTBALL: "Fútbol",
  BASKETBALL: "Baloncesto",
  SETS: "Modalidad por Sets (Voleibol / Tenis)",
};

export const FORMAT_LABELS: Record<TournamentFormat, string> = {
  LEAGUE: "Liga (Todos contra todos)",
  KNOCKOUT: "Eliminación Directa",
  GROUPS_PLAYOFFS: "Fase de Grupos + Playoffs",
};

export const SCORING_LABELS: Record<ScoringStrategyKey, string> = {
  FOOTBALL_3_1_0: "Fútbol estándar (3-1-0)",
  FOOTBALL_2_1_0: "Fútbol clásico (2-1-0)",
  BASKETBALL_2_1: "Baloncesto FIBA (2-1)",
  SETS_3_2_1_0: "Sets (3-0/3-1: 3-0 pts, Tie-break: 2-1)",
};
