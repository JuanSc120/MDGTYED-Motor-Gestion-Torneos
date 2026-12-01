export type SportModality = "FOOTBALL" | "BASKETBALL" | "SETS";

export type TournamentFormat = "LEAGUE" | "KNOCKOUT" | "GROUPS_PLAYOFFS";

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

export type ScoringStrategyKey =
  | "FOOTBALL_3_1_0"
  | "FOOTBALL_2_1_0"
  | "BASKETBALL_2_1"
  | "SETS_3_2_1_0";

export type TieBreakStrategyKey =
  | "GOAL_DIFFERENCE"
  | "HEAD_TO_HEAD"
  | "GOALS_FOR"
  | "FAIR_PLAY";

export type MatchEventType =
  | "GOAL"
  | "ASSIST"
  | "YELLOW_CARD"
  | "RED_CARD"
  | "POINT"
  | "FOUL"
  | "ACE"
  | "SET_POINT";

export type UserRole = "ORGANIZER" | "REFEREE" | "SPECTATOR";

export interface TournamentCapacity {
  min: number;
  max: number;
}

export interface TournamentPhaseConfig {
  id: string;
  name: string;
  type: "LEAGUE" | "GROUP" | "PLAYOFF";
  groupCount?: number;
  qualifiersPerGroup?: number;
  doubleRoundRobin?: boolean;
}

export interface SetScore {
  home: number;
  away: number;
}

export interface MatchScore {
  home: number;
  away: number;
  sets?: SetScore[];
  isOfficial: boolean;
}

export const MODALITY_ALLOWED_EVENTS: Record<SportModality, readonly MatchEventType[]> = {
  FOOTBALL: ["GOAL", "ASSIST", "YELLOW_CARD", "RED_CARD"],
  BASKETBALL: ["POINT", "ASSIST", "FOUL"],
  SETS: ["ACE", "SET_POINT", "FOUL"],
};

export const MODALITY_ALLOWED_SCORING: Record<SportModality, readonly ScoringStrategyKey[]> = {
  FOOTBALL: ["FOOTBALL_3_1_0", "FOOTBALL_2_1_0"],
  BASKETBALL: ["BASKETBALL_2_1"],
  SETS: ["SETS_3_2_1_0"],
};
