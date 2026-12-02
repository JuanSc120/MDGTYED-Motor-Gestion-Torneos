import { Match } from "@/domain/entities/Match";
import { DisciplineId, ScoringStrategyKey, SportModality } from "@/domain/entities/types";

export interface MatchPointsResult {
  homePoints: number;
  awayPoints: number;
}

export interface IScoringStrategy {
  readonly key: ScoringStrategyKey;
  readonly label: string;
  readonly description: string;
  readonly allowsDraw: boolean;
  readonly supportedModalities: readonly SportModality[];
  readonly supportedDisciplines: readonly DisciplineId[];
  calculateMatchPoints(match: Match): MatchPointsResult;
}
