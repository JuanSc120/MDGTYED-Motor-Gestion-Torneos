import { Match } from "@/domain/entities/Match";
import { ScoringStrategyKey, SportModality } from "@/domain/entities/types";

export interface MatchPointsResult {
  homePoints: number;
  awayPoints: number;
}

export interface IScoringStrategy {
  readonly key: ScoringStrategyKey;
  readonly label: string;
  readonly supportedModalities: readonly SportModality[];
  calculateMatchPoints(match: Match): MatchPointsResult;
}
