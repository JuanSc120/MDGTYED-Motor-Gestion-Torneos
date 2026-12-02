export type {
  DisciplineCategory,
  DisciplineId,
  DisciplineMetadata,
  LegacySportModality,
  LegacyTournamentFormat,
  MatchEventType,
  ScoringStrategyKey,
  SeriesFormat,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentFormat,
} from "./Discipline";

export {
  ALL_DISCIPLINES,
  DISCIPLINE_CATALOG,
  EVENT_TYPE_LABELS,
  SERIES_FORMAT_LABELS,
  TOURNAMENT_FORMAT_LABELS,
  getBestOfCount,
  getDisciplineMeta,
  modalityToDisciplineId,
  normalizeTournamentFormat,
} from "./Discipline";

import type {
  DisciplineId,
  LegacySportModality,
  MatchEventType,
  ScoringStrategyKey,
} from "./Discipline";

export type { CrestIcon, CrestStyle } from "./Participant";

export interface DisciplineRuntimeConfig {
  mapPool?: string[];
  overtimeRule?: string;
  periodDurationMinutes?: number;
  periodsCount?: number;
  pointsPerSet?: number;
  dateRange?: string;
  location?: string;
  prizePool?: string;
}

export const DISCIPLINE_MAP_POOLS: Partial<Record<DisciplineId, readonly string[]>> = {
  VALORANT: ["Abyss", "Bind", "Haven", "Lotus", "Sunset", "Ascent", "Split"],
  CS2: ["Mirage", "Inferno", "Nuke", "Ancient", "Anubis", "Dust2", "Vertigo"],
  LOL: ["Summoner's Rift (Draft)", "Summoner's Rift (Fearless)"],
  DOTA2: ["Captains Mode (Radiant/Dire)"],
};

export type SportModality = LegacySportModality;

export type TournamentStatusName =
  | "DRAFT"
  | "REGISTRATION_OPEN"
  | "IN_PROGRESS"
  | "PAUSED"
  | "FINALIZED";

export type MatchStatusName =
  | "SCHEDULED"
  | "LIVE"
  | "HALFTIME"
  | "SUSPENDED"
  | "FINISHED";

export type BracketSide = "UPPER" | "LOWER" | "GRAND_FINAL";

export type UserRole = "ORGANIZER" | "REFEREE" | "SPECTATOR";

export interface TournamentCapacity {
  min: number;
  max: number;
}

export interface TournamentPhaseConfig {
  id: string;
  name: string;
  type: "LEAGUE" | "GROUP" | "PLAYOFF" | "SWISS";
  groupCount?: number;
  qualifiersPerGroup?: number;
  doubleRoundRobin?: boolean;
  swissRounds?: number;
}

export interface SetScore {
  home: number;
  away: number;
}

export interface MatchPeriod {
  number: number;
  label: string;
  home: number;
  away: number;
}

export interface MatchScore {
  home: number;
  away: number;
  sets?: SetScore[];
  periods?: MatchPeriod[];
  isOfficial: boolean;
}

export const MODALITY_ALLOWED_EVENTS: Record<SportModality, readonly MatchEventType[]> = {
  FOOTBALL: ["GOAL", "ASSIST", "YELLOW_CARD", "RED_CARD"],
  BASKETBALL: ["POINTS_2", "POINTS_3", "FREE_THROW", "REBOUND", "ASSIST", "FOUL", "POINT"],
  SETS: ["SET_WIN", "ACE", "BLOCK", "SET_POINT", "FOUL", "MAP_WIN", "KILL", "DEATH", "ASSIST", "MVP_ROUND"],
};

export const MODALITY_ALLOWED_SCORING: Record<SportModality, readonly ScoringStrategyKey[]> = {
  FOOTBALL: ["FOOTBALL_3_1_0", "FOOTBALL_2_1_0"],
  BASKETBALL: ["BASKETBALL_2_1"],
  SETS: ["SETS_3_2_1_0", "ESPORTS_SERIES_3_0", "ESPORTS_MAP_SPLIT"],
};
