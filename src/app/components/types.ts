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
    className: "border-slate-600/60 bg-slate-800/80 text-slate-200",
  },
  REGISTRATION_OPEN: {
    label: "Inscripciones Abiertas",
    className: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  },
  IN_PROGRESS: {
    label: "En Curso",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  PAUSED: {
    label: "Pausado",
    className: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  FINALIZED: {
    label: "Finalizado",
    className: "border-purple-500/40 bg-purple-500/15 text-purple-300",
  },
};

export const MATCH_STATUS_BADGES: Record<
  string,
  { label: string; className: string }
> = {
  SCHEDULED: {
    label: "Programado",
    className: "border-slate-600/50 bg-slate-800 text-slate-300",
  },
  LIVE: {
    label: "En Vivo",
    className: "border-rose-500/50 bg-rose-500/20 text-rose-300",
  },
  HALFTIME: {
    label: "Descanso / Mapa",
    className: "border-amber-500/50 bg-amber-500/20 text-amber-300",
  },
  SUSPENDED: {
    label: "Suspendido",
    className: "border-orange-500/50 bg-orange-500/20 text-orange-300",
  },
  FINISHED: {
    label: "Finalizado",
    className: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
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
