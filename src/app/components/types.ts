import type {
  DisciplineCategory,
  DisciplineId,
  ScoringStrategyKey,
  SeriesFormat,
  SportModality,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentStatusName,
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
  organizer: string;
  category: DisciplineCategory;
  disciplineId: DisciplineId;
  modality: SportModality;
  format: TournamentFormat;
  seriesFormat: SeriesFormat;
  status: TournamentStatusName;
  isPublished: boolean;
  participantCount: number;
  maxParticipants: number;
  dateRange?: string;
  location?: string;
  prizePool?: string;
  ownerId?: string;
  isOwner?: boolean;
  effectiveRole?: "ADMIN" | "OWNER" | "SCOREKEEPER" | "SPECTATOR";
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

export const MODALITY_LABELS: Record<SportModality, string> = {
  FOOTBALL: "Fútbol",
  BASKETBALL: "Baloncesto",
  SETS: "Modalidad por Sets / Mapas",
};

export const STATUS_BADGES: Record<
  TournamentStatusName,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Borrador",
    className: "badge-draft",
  },
  REGISTRATION_OPEN: {
    label: "Inscripciones Abiertas",
    className: "badge-open",
  },
  IN_PROGRESS: {
    label: "En Curso",
    className: "badge-live",
  },
  PAUSED: {
    label: "Pausado",
    className: "badge-paused",
  },
  FINALIZED: {
    label: "Finalizado",
    className: "badge-finalized",
  },
};

export const MATCH_STATUS_BADGES: Record<
  string,
  { label: string; className: string }
> = {
  SCHEDULED: {
    label: "Programado",
    className: "badge-draft",
  },
  LIVE: {
    label: "En Vivo",
    className: "badge-match-live",
  },
  HALFTIME: {
    label: "Descanso / Mapa",
    className: "badge-paused",
  },
  SUSPENDED: {
    label: "Suspendido",
    className: "badge-match-suspended",
  },
  FINISHED: {
    label: "Finalizado",
    className: "badge-live",
  },
};

export const SCORING_DETAILS: Record<
  ScoringStrategyKey,
  { label: string; breakdown: string }
> = {
  FOOTBALL_3_1_0: {
    label: "Fútbol Estándar (3 - 1 - 0)",
    breakdown: "Victoria: 3 pts · Empate: 1 pt · Derrota: 0 pts",
  },
  FOOTBALL_2_1_0: {
    label: "Fútbol Clásico (2 - 1 - 0)",
    breakdown: "Victoria: 2 pts · Empate: 1 pt · Derrota: 0 pts",
  },
  BASKETBALL_2_1: {
    label: "Baloncesto FIBA (2 - 1 - 0)",
    breakdown: "Victoria: 2 pts · Derrota: 1 pt · No presentación: 0 pts",
  },
  SETS_3_2_1_0: {
    label: "Voleibol / Sets (3-2-1-0)",
    breakdown: "3-0 / 3-1: 3 pts · Tie-break 3-2: 2 pts ganador / 1 pt perdedor",
  },
  ESPORTS_SERIES_3_0: {
    label: "Esports Serie Ganada (3 - 0)",
    breakdown: "Serie ganada (Bo1/Bo3/Bo5): 3 pts · Serie perdida: 0 pts",
  },
  ESPORTS_MAP_SPLIT: {
    label: "Esports Reparto por Mapas (3-2-1-0)",
    breakdown: "2-0 / 3-0: 3-0 pts · Victoria cerrada (2-1 / 3-2): 2 pts ganador / 1 pt perdedor",
  },
};

export const TIEBREAK_LABELS: Record<TieBreakStrategyKey, string> = {
  GOAL_DIFFERENCE: "Diferencia de Goles / Puntos",
  HEAD_TO_HEAD: "Enfrentamiento Directo",
  GOALS_FOR: "Goles / Puntos a Favor",
  FAIR_PLAY: "Fair Play (Tarjetas / Faltas)",
  MAP_DIFFERENTIAL: "Diferencia de Mapas / Sets",
  ROUND_DIFFERENTIAL: "Diferencia de Rondas (Valorant / CS2)",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  ORGANIZER: "Organizador / Admin",
  REFEREE: "Planillero / Árbitro",
  SPECTATOR: "Espectador",
};
