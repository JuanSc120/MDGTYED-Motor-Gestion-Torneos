import { Tournament } from "@/domain/entities/Tournament";
import {
  ScoringStrategyKey,
  SportModality,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
} from "@/domain/entities/types";

export interface TournamentBuildDraft {
  id?: string;
  name?: string;
  modality?: SportModality;
  format?: TournamentFormat;
  minParticipants?: number;
  maxParticipants?: number;
  phases: TournamentPhaseConfig[];
  scoringStrategyKey?: ScoringStrategyKey;
  tieBreakOrder: TieBreakStrategyKey[];
  bestOfSets?: number;
  isPublished?: boolean;
}

export interface ITournamentBuilder {
  setId(id: string): this;
  setName(name: string): this;
  setModality(modality: SportModality): this;
  setFormat(format: TournamentFormat): this;
  setCapacity(min: number, max: number): this;
  setPhases(phases: TournamentPhaseConfig[]): this;
  setScoringStrategy(strategyKey: ScoringStrategyKey): this;
  setTieBreakOrder(criteria: TieBreakStrategyKey[]): this;
  setBestOfSets(bestOfSets: number): this;
  setPublished(isPublished: boolean): this;
  reset(): this;
  build(): Tournament;
}
