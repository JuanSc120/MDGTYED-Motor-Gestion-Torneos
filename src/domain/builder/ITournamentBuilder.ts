import { Participant } from "@/domain/entities/Participant";
import { Tournament } from "@/domain/entities/Tournament";
import {
  DisciplineCategory,
  DisciplineId,
  DisciplineRuntimeConfig,
  LegacyTournamentFormat,
  ScoringStrategyKey,
  SeriesFormat,
  SportModality,
  StatisticsStrategyKey,
  TieBreakStrategyKey,
  TournamentFormat,
  TournamentPhaseConfig,
} from "@/domain/entities/types";
import { IScoringStrategy } from "@/domain/strategy/scoring/IScoringStrategy";
import { IStatisticsStrategy } from "@/domain/strategy/statistics/IStatisticsStrategy";
import { ITieBreakStrategy } from "@/domain/strategy/tiebreak/ITieBreakStrategy";

export interface TournamentBuildDraft {
  id?: string;
  name?: string;
  organizer?: string;
  category?: DisciplineCategory;
  disciplineId?: DisciplineId;
  modality?: SportModality;
  format?: TournamentFormat;
  seriesFormat?: SeriesFormat;
  minParticipants?: number;
  maxParticipants?: number;
  groupsCount?: number;
  phases: TournamentPhaseConfig[];
  scoringStrategyKey?: ScoringStrategyKey;
  tieBreakOrder: TieBreakStrategyKey[];
  statisticsStrategyKey?: StatisticsStrategyKey;
  bestOfSets?: number;
  disciplineConfig?: DisciplineRuntimeConfig;
  isPublished?: boolean;
  initialParticipants: Participant[];
}

export interface ITournamentBuilder {
  setId(id: string): this;
  setBasicInfo(name: string, organizer: string, isPublished: boolean): this;
  setDiscipline(category: DisciplineCategory, disciplineId: DisciplineId): this;
  setFormat(
    format: TournamentFormat | LegacyTournamentFormat,
    seriesFormat?: SeriesFormat,
    maxParticipants?: number,
    groupsCount?: number
  ): this;
  setScoringStrategy(strategy: IScoringStrategy | ScoringStrategyKey): this;
  setTieBreakStrategies(strategies: Array<ITieBreakStrategy | TieBreakStrategyKey>): this;
  setStatisticsStrategy(strategy: IStatisticsStrategy<unknown> | StatisticsStrategyKey): this;
  addInitialParticipants(participants: Participant[]): this;

  // Helpers fluides adicionales / compatibilidad
  setName(name: string): this;
  setModality(modality: SportModality): this;
  setCapacity(min: number, max: number): this;
  setPhases(phases: TournamentPhaseConfig[]): this;
  setTieBreakOrder(criteria: TieBreakStrategyKey[]): this;
  setBestOfSets(bestOfSets: number): this;
  setDisciplineConfig(config: DisciplineRuntimeConfig): this;
  setPublished(isPublished: boolean): this;
  reset(): this;
  build(): Tournament;
}
