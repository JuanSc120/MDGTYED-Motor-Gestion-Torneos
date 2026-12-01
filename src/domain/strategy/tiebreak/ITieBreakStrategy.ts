import { Match } from "@/domain/entities/Match";
import { TieBreakStrategyKey } from "@/domain/entities/types";
import { IScoringStrategy } from "@/domain/strategy/scoring/IScoringStrategy";

export interface StandingEntry {
  position: number;
  participantId: string;
  participantName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  yellowCards: number;
  redCards: number;
  fairPlayPenalty: number;
  isTied: boolean;
  tiedWith: string[];
}

export interface TieBreakContext {
  officialMatches: readonly Match[];
  scoringStrategy: IScoringStrategy;
  tiedParticipantIds: readonly string[];
}

export interface ITieBreakStrategy {
  readonly key: TieBreakStrategyKey;
  readonly label: string;
  compare(a: StandingEntry, b: StandingEntry, context: TieBreakContext): number;
}
